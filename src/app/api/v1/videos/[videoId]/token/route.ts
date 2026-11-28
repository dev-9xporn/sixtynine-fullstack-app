import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import { VideoAsset } from "@/models/videoAsset.model";
import { connectDB } from "@/lib/db";
import { getClientUaHash, isValidReferer } from "@/lib/stream-security";

const HLS_SECRET = process.env.HLS_KEY_SECRET;
const APP_API_KEY = process.env.NEXT_PUBLIC_INTERNAL_API_KEY;
const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;

// ==========================================
// IN-MEMORY ASSET CACHE, NEGATIVE CACHE & RATE LIMITER
// ==========================================

interface CachedVideoAssetMeta {
  folderKey: string;
  isEncrypted: boolean;
  subtitles: Array<{
    url?: string;
    language?: string;
    label?: string;
    isDefault?: boolean;
  }>;
  storyboardKey: string | null;
  expiresAt: number;
}

const validAssetCache = new Map<string, CachedVideoAssetMeta>();
const VALID_ASSET_TTL_MS = 5 * 60 * 1000; // 5-minute RAM cache to reduce MongoDB load
const MAX_VALID_ASSETS = 5000;

const invalidAssetIds = new Map<string, number>();
const INVALID_ASSET_TTL_MS = 10 * 60 * 1000; // Block invalid/fake IDs for 10 minutes
const MAX_INVALID_ASSETS = 5000;

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const ipTokenRateMap = new Map<string, RateLimitEntry>();
const RATE_WINDOW_MS = 60 * 1000; // 1-minute window
const MAX_TOKENS_PER_MIN = 80; // Safe limit for 3-4 concurrent tabs & shared IPs
const MAX_RATE_MAP_SIZE = 10000;

function cleanupExpiredRateLimits(now: number): void {
  for (const [key, entry] of ipTokenRateMap.entries()) {
    if (entry.resetAt <= now) {
      ipTokenRateMap.delete(key);
    }
  }
}

function checkRateLimit(ip: string): {
  limited: boolean;
  retryAfterSec: number;
} {
  const now = Date.now();
  const entry = ipTokenRateMap.get(ip);

  if (!entry || entry.resetAt <= now) {
    // Purge only expired entries when the rate limit map reaches capacity
    if (ipTokenRateMap.size >= MAX_RATE_MAP_SIZE) {
      cleanupExpiredRateLimits(now);
    }
    ipTokenRateMap.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return { limited: false, retryAfterSec: 0 };
  }

  entry.count += 1;

  if (entry.count > MAX_TOKENS_PER_MIN) {
    const retryAfterSec = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
    return { limited: true, retryAfterSec };
  }

  return { limited: false, retryAfterSec: 0 };
}

/**
 * Constant-time comparison for the client `x-app-api-key` header.
 */
function isValidAppApiKey(request: NextRequest): boolean {
  if (!APP_API_KEY) return true;

  const providedKey = request.headers.get("x-app-api-key") || "";
  if (providedKey.length !== APP_API_KEY.length) return false;

  return crypto.timingSafeEqual(
    Buffer.from(providedKey),
    Buffer.from(APP_API_KEY),
  );
}

/**
 * Issues a short-lived (1h) User-Agent-bound HLS playback JWT along with signed
 * subtitle and storyboard VTT URLs.
 */
export async function GET(
  request: NextRequest,
  props: { params: Promise<{ videoId: string }> },
) {
  try {
    if (!HLS_SECRET) {
      return NextResponse.json(
        { error: "Server configuration error." },
        { status: 500 },
      );
    }

    // 1. Hotlink / Referer Origin Check
    if (!isValidReferer(request)) {
      return NextResponse.json(
        { error: "Forbidden: Invalid request origin." },
        { status: 403 },
      );
    }

    // 2. Client App API Key Verification (blocks raw headerless curl/script hits)
    if (!isValidAppApiKey(request)) {
      return NextResponse.json(
        { error: "Unauthorized: Invalid or missing API key." },
        { status: 401, headers: { "Cache-Control": "no-store" } },
      );
    }

    // 3. IP Rate Limiting (allows 3-4 concurrent tabs while blocking bots/scrapers)
    const clientIp =
      request.headers.get("cf-connecting-ip") ||
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      "unknown";

    const rateStatus = checkRateLimit(clientIp);
    if (rateStatus.limited) {
      return NextResponse.json(
        { error: "Too many playback requests. Please try again later." },
        {
          status: 429,
          headers: {
            "Retry-After": String(rateStatus.retryAfterSec),
            "Cache-Control": "no-store",
          },
        },
      );
    }

    const { videoId } = await props.params;
    const cleanVideoId = typeof videoId === "string" ? videoId.trim() : "";

    // Strict 24-character hex ObjectId validation
    if (!OBJECT_ID_REGEX.test(cleanVideoId)) {
      return NextResponse.json(
        { error: "Invalid Video ID format." },
        { status: 400 },
      );
    }

    const normalizedId = cleanVideoId.toLowerCase();
    const now = Date.now();

    // 4. Negative cache check for known invalid/deleted IDs (0ms lookup to protect MongoDB)
    const blockedUntil = invalidAssetIds.get(normalizedId);
    if (blockedUntil) {
      if (blockedUntil > now) {
        return NextResponse.json(
          { error: "Video asset not found or unavailable." },
          { status: 404 },
        );
      }
      invalidAssetIds.delete(normalizedId);
    }

    // 5. Fetch VideoAsset metadata from RAM cache, falling back to MongoDB on cache miss
    let assetMeta = validAssetCache.get(normalizedId);
    if (assetMeta && assetMeta.expiresAt <= now) {
      validAssetCache.delete(normalizedId);
      assetMeta = undefined;
    }

    if (!assetMeta) {
      await connectDB();

      const videoAsset = await VideoAsset.findOne({
        _id: normalizedId,
        isDeleted: false,
      })
        .select(
          "hlsOutput.folderKey hlsOutput.isEncrypted hlsOutput.subtitles hlsOutput.storyboard.vttFile.key",
        )
        .maxTimeMS(2000)
        .lean();

      if (!videoAsset || !videoAsset.hlsOutput?.folderKey) {
        if (invalidAssetIds.size >= MAX_INVALID_ASSETS) {
          const oldestKey = invalidAssetIds.keys().next().value;
          if (oldestKey) invalidAssetIds.delete(oldestKey);
        }
        invalidAssetIds.set(normalizedId, now + INVALID_ASSET_TTL_MS);

        return NextResponse.json(
          { error: "Video asset not found or unavailable." },
          { status: 404 },
        );
      }

      assetMeta = {
        folderKey: videoAsset.hlsOutput.folderKey,
        isEncrypted: Boolean(videoAsset.hlsOutput.isEncrypted),
        subtitles: videoAsset.hlsOutput?.subtitles || [],
        storyboardKey: videoAsset.hlsOutput?.storyboard?.vttFile?.key || null,
        expiresAt: now + VALID_ASSET_TTL_MS,
      };

      if (validAssetCache.size >= MAX_VALID_ASSETS) {
        const oldestKey = validAssetCache.keys().next().value;
        if (oldestKey) validAssetCache.delete(oldestKey);
      }
      validAssetCache.set(normalizedId, assetMeta);
    }

    const {
      folderKey,
      isEncrypted,
      subtitles: dbSubtitles,
      storyboardKey,
    } = assetMeta;
    const uaHash = getClientUaHash(request);

    // 6. Embed folderKey, isEncrypted, and uaHash inside the 1-hour JWT for zero-DB playback
    const payload = {
      videoId: normalizedId,
      folderKey,
      isEncrypted,
      uaHash,
      userId: "guest",
    };
    const playbackToken = jwt.sign(payload, HLS_SECRET, { expiresIn: "1h" });

    const masterPlaylistUrl = `/api/v1/videos/playlist/${normalizedId}?file=master.m3u8&token=${playbackToken}`;

    // 7. Pre-warm master.m3u8 in the background with a 3-second timeout
    const origin = request.nextUrl.origin;
    void fetch(`${origin}${masterPlaylistUrl}`, {
      headers: {
        "user-agent": request.headers.get("user-agent") || "unknown",
        referer: process.env.NEXT_PUBLIC_APP_URL || origin,
      },
      signal: AbortSignal.timeout(3000),
    }).catch(() => {});

    // 8. Prepare signed subtitle track URLs
    const subtitles = dbSubtitles.map((sub) => {
      let filename = sub.url || "";
      if (
        filename &&
        (filename.startsWith("http://") || filename.startsWith("https://"))
      ) {
        try {
          const urlObj = new URL(filename);
          filename = urlObj.pathname.startsWith("/")
            ? urlObj.pathname.substring(1)
            : urlObj.pathname;
        } catch {
          filename = sub.url || "";
        }
      }

      return {
        src: `/api/v1/videos/playlist/${normalizedId}?file=${encodeURIComponent(filename)}&token=${playbackToken}`,
        srcLang: sub.language,
        label: sub.label,
        default: sub.isDefault || false,
      };
    });

    // 9. Build signed storyboard thumbnail VTT URL
    const storyboardUrl = storyboardKey
      ? `/api/v1/videos/playlist/${normalizedId}?file=${encodeURIComponent(storyboardKey)}&token=${playbackToken}`
      : null;

    return NextResponse.json(
      {
        statusCode: 200,
        data: {
          playbackToken,
          masterPlaylistUrl,
          storyboardUrl,
          subtitles,
          isEncrypted,
        },
        message: "Playback token generated successfully",
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate",
        },
      },
    );
  } catch (error: unknown) {
    console.error("Playback Token Generation Error:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
