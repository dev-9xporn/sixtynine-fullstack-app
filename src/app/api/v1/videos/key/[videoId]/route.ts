import { NextRequest, NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import { getClientUaHash, isValidReferer } from "@/lib/stream-security";
import { connectDB } from "@/lib/db";
import { VideoAsset } from "@/models/videoAsset.model";

const HLS_SECRET = process.env.HLS_KEY_SECRET;
const allowedOrigin =
  process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;
const HEX_32_REGEX = /^[0-9a-fA-F]{32}$/;

interface KeyTokenPayload {
  videoId?: string;
  uaHash?: string;
}

// ==========================================
// IN-MEMORY KEY CACHE & NEGATIVE CACHE (Zero-DB Repeat Playback)
// ==========================================

const dbKeyCache = new Map<string, string>(); // videoId -> 32-char hex AES-128 key
const MAX_CACHED_KEYS = 10000;

const missingKeyIds = new Map<string, number>(); // videoId -> expiry timestamp (ms)
const MISSING_KEY_TTL_MS = 10 * 60 * 1000; // Block missing/deleted asset key lookups for 10 minutes
const MAX_MISSING_KEY_IDS = 5000;

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      "Access-Control-Allow-Origin": allowedOrigin,
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
      "Access-Control-Allow-Credentials": "true",
    },
  });
}

export async function GET(
  request: NextRequest,
  props: { params: Promise<{ videoId: string }> },
) {
  try {
    // Ensure AES-128 HLS signing secret is configured before processing requests
    if (!HLS_SECRET) {
      return NextResponse.json(
        { error: "Server configuration missing." },
        { status: 500 },
      );
    }

    // Reject hotlinked or unauthorized cross-origin requests
    if (!isValidReferer(request)) {
      return NextResponse.json(
        { error: "Forbidden: Invalid request origin." },
        { status: 403 },
      );
    }

    const { videoId } = await props.params;
    const token = request.nextUrl.searchParams.get("token");

    // Validate videoId format and presence of playback JWT token
    if (!videoId || !token || !OBJECT_ID_REGEX.test(videoId)) {
      return NextResponse.json(
        { error: "Unauthorized: Missing or invalid parameters." },
        { status: 401 },
      );
    }

    // Verify JWT signature and expiration
    let decoded: KeyTokenPayload;
    try {
      decoded = jwt.verify(token, HLS_SECRET) as KeyTokenPayload;
    } catch {
      return NextResponse.json(
        { error: "Forbidden: Invalid or expired token." },
        { status: 403 },
      );
    }

    // Ensure token was issued for the requested video asset
    if (decoded.videoId !== videoId) {
      return NextResponse.json(
        { error: "Forbidden: Token video mismatch." },
        { status: 403 },
      );
    }

    // Bind key delivery to the client User-Agent fingerprint to deter token sharing
    const currentUaHash = getClientUaHash(request);
    if (!decoded.uaHash || decoded.uaHash !== currentUaHash) {
      return NextResponse.json(
        { error: "Forbidden: Client device mismatch." },
        { status: 403 },
      );
    }

    const normalizedId = videoId.toLowerCase();

    // 1. O(1) RAM cache lookup for sub-millisecond repeated key delivery
    let hexKey = dbKeyCache.get(normalizedId);

    // 2. On cache miss, check negative cache first before querying MongoDB once
    if (!hexKey) {
      const now = Date.now();
      const blockedUntil = missingKeyIds.get(normalizedId);
      if (blockedUntil) {
        if (blockedUntil > now) {
          return NextResponse.json(
            { error: "Encryption key not found." },
            { status: 404 },
          );
        }
        missingKeyIds.delete(normalizedId);
      }

      await connectDB();
      const asset = await VideoAsset.findOne({
        _id: normalizedId,
        isDeleted: false,
      })
        .select("hlsOutput.encryptionKey")
        .maxTimeMS(2000)
        .lean();

      const fetchedKey = asset?.hlsOutput?.encryptionKey;

      // Cache missing keys negatively to protect DB from repeated invalid requests
      if (!fetchedKey || typeof fetchedKey !== "string") {
        if (missingKeyIds.size >= MAX_MISSING_KEY_IDS) {
          const oldest = missingKeyIds.keys().next().value;
          if (oldest) missingKeyIds.delete(oldest);
        }
        missingKeyIds.set(normalizedId, now + MISSING_KEY_TTL_MS);

        return NextResponse.json(
          { error: "Encryption key not found." },
          { status: 404 },
        );
      }

      hexKey = fetchedKey.trim();

      // Evict oldest entry when cache reaches capacity (FIFO bound)
      if (dbKeyCache.size >= MAX_CACHED_KEYS) {
        const oldest = dbKeyCache.keys().next().value;
        if (oldest) dbKeyCache.delete(oldest);
      }
      dbKeyCache.set(normalizedId, hexKey);
    }

    // Validate 32-char hex string and convert to a raw 16-byte AES-128 key buffer
    if (!HEX_32_REGEX.test(hexKey)) {
      return NextResponse.json(
        { error: "Invalid encryption key format." },
        { status: 500 },
      );
    }

    const keyBuffer = Buffer.from(hexKey, "hex");
    if (keyBuffer.length !== 16) {
      return NextResponse.json(
        { error: "Invalid encryption key format." },
        { status: 500 },
      );
    }

    // Return raw binary AES-128 key with private caching for HLS segment decryption
    return new NextResponse(keyBuffer, {
      status: 200,
      headers: {
        "Content-Type": "application/octet-stream",
        "Cache-Control": "private, max-age=3600, immutable",
        "Access-Control-Allow-Origin": allowedOrigin,
        "Access-Control-Allow-Credentials": "true",
      },
    });
  } catch (error) {
    console.error("HLS Key Delivery Error:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}