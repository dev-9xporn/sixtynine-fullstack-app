import { NextRequest, NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { r2Client, R2_PRIVATE_BUCKET } from "@/lib/r2";
import { getClientUaHash, isValidReferer } from "@/lib/stream-security";

const HLS_SECRET = process.env.HLS_KEY_SECRET;

// Normalize optional custom stream domain (strip leading '=' and trailing slashes, enforce https)
const rawCustomDomain = (
  process.env.R2_PRIVATE_DOMAIN ||
  process.env.R2_PUBLIC_STREAM_DOMAIN ||
  ""
).trim();

const cleanedDomain = rawCustomDomain.replace(/^=+/, "").replace(/\/+$/, "");

const CUSTOM_STREAM_DOMAIN =
  cleanedDomain && !cleanedDomain.startsWith("http")
    ? `https://${cleanedDomain}`
    : cleanedDomain;

// Allow only playlist, subtitle/storyboard VTT, and image asset extensions
const ALLOWED_EXT_REGEX = /\.(m3u8|vtt|webp|jpg|jpeg|png)$/i;
const allowedOrigin =
  process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

interface PlaybackTokenPayload {
  videoId: string;
  folderKey: string;
  isEncrypted?: boolean;
  uaHash?: string;
}

// ==========================================
// IN-MEMORY TEMPLATE CACHE & SINGLE-FLIGHT DEDUPLICATION
// ==========================================

// Cache processed M3U8/VTT templates using a __TOKEN__ placeholder for fast per-request token injection
const processedTextCache = new Map<
  string,
  { template: string; contentType: string; expiresAt: number }
>();

// Coalesce concurrent R2 fetches for the same resource into a single upstream request
const inFlightR2Fetches = new Map<
  string,
  Promise<{ template: string; contentType: string }>
>();

// Match image filenames inside WebVTT storyboard cues while preserving indentation and fragments/queries
const VTT_IMAGE_LINE_REGEX =
  /^([ \t]*)([^\r\n#\s]+\.(?:webp|jpg|jpeg|png))(.*)$/gm;

// Return custom CDN/stream URL when configured, otherwise generate a presigned R2 GET URL
async function resolveMediaObjectUrl(
  bucket: string,
  key: string,
  expiresIn: number,
): Promise<string> {
  if (CUSTOM_STREAM_DOMAIN) {
    const cleanKey = key.replace(/^\//, "");
    return `${CUSTOM_STREAM_DOMAIN}/${cleanKey}`;
  }
  return getSignedUrl(
    r2Client,
    new GetObjectCommand({ Bucket: bucket, Key: key }),
    { expiresIn },
  );
}

// Handle CORS preflight requests for playlist, VTT, and media endpoints
export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      "Access-Control-Allow-Origin": allowedOrigin,
      "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
      "Access-Control-Allow-Headers":
        "Content-Type, Authorization, x-app-api-key",
    },
  });
}

export async function GET(
  request: NextRequest,
  props: { params: Promise<{ videoId: string }> },
) {
  try {
    // Ensure JWT signing secret is configured before validating tokens
    if (!HLS_SECRET) {
      return NextResponse.json(
        { error: "Server configuration missing." },
        { status: 500 },
      );
    }

    // Block hotlinking and unauthorized referers
    if (!isValidReferer(request)) {
      return NextResponse.json(
        { error: "Forbidden: Invalid request origin." },
        { status: 403 },
      );
    }

    const { videoId } = await props.params;
    const searchParams = request.nextUrl.searchParams;
    const token = searchParams.get("token");
    const requestedFile = searchParams.get("file") || "master.m3u8";

    // Require both video identifier and playback token
    if (!videoId || !token) {
      return NextResponse.json(
        { error: "Unauthorized: Missing required parameters." },
        { status: 401 },
      );
    }

    // Decode URI-encoded file path safely
    let decodedFile: string;
    try {
      decodedFile = decodeURIComponent(requestedFile);
    } catch {
      return NextResponse.json(
        { error: "Invalid file path." },
        { status: 400 },
      );
    }

    // Reject path traversal attempts, backslashes, leading slashes, and disallowed extensions
    if (
      decodedFile.includes("..") ||
      decodedFile.includes("\\") ||
      decodedFile.startsWith("/") ||
      !ALLOWED_EXT_REGEX.test(decodedFile)
    ) {
      return NextResponse.json(
        { error: "Invalid or unsupported file path." },
        { status: 400 },
      );
    }

    // Verify JWT signature and expiration
    let decoded: PlaybackTokenPayload;
    try {
      decoded = jwt.verify(token, HLS_SECRET) as PlaybackTokenPayload;
    } catch {
      return NextResponse.json(
        { error: "Invalid or expired playback token." },
        { status: 403 },
      );
    }

    // Confirm token belongs to the requested videoId and includes a valid folderKey
    if (decoded.videoId !== videoId || !decoded.folderKey) {
      return NextResponse.json(
        { error: "Forbidden: Token video mismatch." },
        { status: 403 },
      );
    }

    // Enforce User-Agent binding to prevent cross-device token reuse
    const currentUaHash = getClientUaHash(request);
    if (!decoded.uaHash || decoded.uaHash !== currentUaHash) {
      return NextResponse.json(
        { error: "Forbidden: Client device mismatch." },
        { status: 403 },
      );
    }

    // Resolve private R2 bucket name
    const bucketName = R2_PRIVATE_BUCKET || process.env.R2_PRIVATE_BUCKET_NAME;
    if (!bucketName) {
      return NextResponse.json(
        { error: "R2 bucket configuration missing." },
        { status: 500 },
      );
    }

    // Normalize asset folder prefix and resolve full object key inside R2
    const folderKey = decoded.folderKey.replace(/\/$/, "");
    const rootMediaPrefix = folderKey.endsWith("/videos")
      ? folderKey.slice(0, -"/videos".length)
      : folderKey;

    const cleanRequested = decodedFile.replace(/^\//, "");
    const objectKey = cleanRequested.startsWith(rootMediaPrefix)
      ? cleanRequested
      : `${folderKey}/${cleanRequested}`;

    // Redirect image/thumbnail requests directly to the resolved stream URL or presigned R2 URL
    if (/\.(webp|jpg|jpeg|png)$/i.test(cleanRequested)) {
      const targetImageUrl = await resolveMediaObjectUrl(
        bucketName,
        objectKey,
        7200,
      );
      return NextResponse.redirect(targetImageUrl, {
        status: 302,
        headers: {
          "Cache-Control": "public, max-age=3600",
        },
      });
    }

    const cacheKey = `${videoId}:${objectKey}`;
    const now = Date.now();
    const cachedEntry = processedTextCache.get(cacheKey);

    let templateData: { template: string; contentType: string };

    // Serve cached rewritten playlist/VTT template if still valid
    if (cachedEntry && cachedEntry.expiresAt > now) {
      templateData = {
        template: cachedEntry.template,
        contentType: cachedEntry.contentType,
      };
    } else {
      // Join an existing in-flight fetch if another request is already loading this object
      let fetchPromise = inFlightR2Fetches.get(cacheKey);

      if (!fetchPromise) {
        fetchPromise = (async () => {
          const sourceUrl = await resolveMediaObjectUrl(
            bucketName,
            objectKey,
            300,
          );

          // Fetch raw playlist or VTT file from R2 with a timeout guard
          const r2Response = await fetch(sourceUrl, {
            headers: {
              Referer: process.env.NEXT_PUBLIC_APP_URL || "https://9xporn.com",
            },
            signal: AbortSignal.timeout(8000),
          });
          if (!r2Response.ok) {
            console.error("❌ R2 Fetch Failed:", r2Response.status, sourceUrl);
            throw new Error(`NOT_FOUND:${r2Response.status}`);
          }

          const rawText = await r2Response.text();
          if (!rawText || !rawText.trim()) {
            throw new Error("EMPTY_FILE");
          }

          // Determine parent directory of the current file for resolving relative references
          const currentFolder = objectKey.includes("/")
            ? objectKey.substring(0, objectKey.lastIndexOf("/"))
            : folderKey;

          // Rewrite relative storyboard/subtitle image paths inside WebVTT files
          if (cleanRequested.endsWith(".vtt")) {
            const uniqueImgFiles = new Set<string>();
            VTT_IMAGE_LINE_REGEX.lastIndex = 0;
            let m: RegExpExecArray | null;
            while ((m = VTT_IMAGE_LINE_REGEX.exec(rawText)) !== null) {
              const imgFile = m[2];
              if (!imgFile.startsWith("http")) {
                uniqueImgFiles.add(imgFile);
              }
            }

            // Resolve unique image URLs in parallel
            const resolvedImageMap = new Map<string, string>();
            await Promise.all(
              Array.from(uniqueImgFiles).map(async (imgFile) => {
                const fullImgPath = imgFile.startsWith(rootMediaPrefix)
                  ? imgFile
                  : imgFile.includes("/")
                    ? imgFile
                    : `${currentFolder}/${imgFile}`;
                const resolvedImgUrl = await resolveMediaObjectUrl(
                  bucketName,
                  fullImgPath,
                  7200,
                );
                resolvedImageMap.set(imgFile, resolvedImgUrl);
              }),
            );

            // Replace matched VTT image references with resolved URLs
            VTT_IMAGE_LINE_REGEX.lastIndex = 0;
            const vttTemplate = rawText.replace(
              VTT_IMAGE_LINE_REGEX,
              (_, indent, imgFile, hash) => {
                const resolvedUrl = resolvedImageMap.get(imgFile) || imgFile;
                return `${indent}${resolvedUrl}${hash}`;
              },
            );

            return { template: vttTemplate, contentType: "text/vtt" };
          }

          // Rewrite HLS (.m3u8) tags, variant playlists, and media segments (.ts/.m4s)
          const lines = rawText.split(/\r?\n/);
          const templateLines = await Promise.all(
            lines.map(async (line) => {
              const trimmed = line.trim();

              // Route AES-128 key URI through the protected key endpoint with token placeholder
              if (trimmed.startsWith("#EXT-X-KEY")) {
                return trimmed.replace(
                  /URI="([^"]+)"/,
                  `URI="/api/v1/videos/key/${videoId}?token=__TOKEN__"`,
                );
              }

              // Route alternate renditions and master stream variant URIs through this proxy route
              if (
                trimmed.startsWith("#EXT-X-MEDIA") ||
                trimmed.startsWith("#EXT-X-STREAM-INF")
              ) {
                return trimmed.replace(/URI="([^"]+)"/, (_, mediaPath) => {
                  const fullMediaPath = mediaPath.startsWith("http")
                    ? mediaPath
                    : mediaPath.includes("/")
                      ? mediaPath
                      : `${currentFolder}/${mediaPath}`;
                  return `URI="/api/v1/videos/playlist/${videoId}?file=${encodeURIComponent(fullMediaPath)}&token=__TOKEN__"`;
                });
              }

              // Preserve comments, HLS tags, and blank lines unchanged
              if (!trimmed || trimmed.startsWith("#")) return line;

              // Extract filename if an absolute URL was written in the manifest
              let filename = trimmed;
              if (
                filename.startsWith("http://") ||
                filename.startsWith("https://")
              ) {
                try {
                  const url = new URL(filename);
                  filename = url.pathname.split("/").pop() || filename;
                } catch {}
              }

              const fullFilePath = filename.includes("/")
                ? filename
                : `${currentFolder}/${filename}`;

              // Proxy nested variant/rendition playlists with token placeholder
              if (filename.endsWith(".m3u8")) {
                return `/api/v1/videos/playlist/${videoId}?file=${encodeURIComponent(fullFilePath)}&token=__TOKEN__`;
              }

              // Resolve segment URLs (.ts / .m4s) directly to custom stream domain or signed R2 URL
              if (filename.endsWith(".ts") || filename.endsWith(".m4s")) {
                return resolveMediaObjectUrl(bucketName, fullFilePath, 7200);
              }

              return line;
            }),
          );

          return {
            template: templateLines.join("\n"),
            contentType: "application/vnd.apple.mpegurl",
          };
        })().finally(() => {
          // Always clear in-flight entry once settled so subsequent requests can refresh if needed
          inFlightR2Fetches.delete(cacheKey);
        });

        inFlightR2Fetches.set(cacheKey, fetchPromise);
      }

      // Map upstream fetch/timeout/not-found errors to clean HTTP responses
      try {
        templateData = await fetchPromise;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "";
        const name = err instanceof Error ? err.name : "";
        if (name === "TimeoutError" || name === "AbortError") {
          return NextResponse.json(
            { error: "Upstream stream storage timeout." },
            { status: 504 },
          );
        }
        if (msg.startsWith("NOT_FOUND") || msg === "EMPTY_FILE") {
          return NextResponse.json(
            { error: "Requested stream file not found." },
            { status: 404 },
          );
        }
        throw err;
      }

      // Evict oldest cached entry when cache reaches capacity (300 items)
      if (processedTextCache.size >= 300) {
        const oldestKey = processedTextCache.keys().next().value;
        if (oldestKey) processedTextCache.delete(oldestKey);
      }

      // Cache processed template for 1 hour (3600s)
      processedTextCache.set(cacheKey, {
        ...templateData,
        expiresAt: now + 3600 * 1000,
      });
    }

    // Inject the caller's token into the cached template before returning
    const finalBody = templateData.template.replaceAll(
      "__TOKEN__",
      encodeURIComponent(token),
    );

    return new NextResponse(finalBody, {
      status: 200,
      headers: {
        "Content-Type": templateData.contentType,
        "Cache-Control": "private, max-age=1800",
        "Access-Control-Allow-Origin": allowedOrigin,
        "Access-Control-Allow-Methods": "GET, OPTIONS",
      },
    });
  } catch (error: unknown) {
    console.error("❌ Playlist Delivery Error:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
