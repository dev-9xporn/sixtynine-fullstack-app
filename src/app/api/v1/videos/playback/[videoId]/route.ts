import { NextRequest, NextResponse } from "next/server";
import jwt from "jsonwebtoken";

const WORKER_DOMAIN = process.env.NEXT_PUBLIC_HLS_WORKER_URL;
const HLS_SECRET = process.env.HLS_KEY_SECRET;

interface PlaybackTokenPayload {
  videoId: string;
  folderKey: string;
  isEncrypted: boolean;
  userId?: string;
}

// টোকেন ছাড়াই (videoId:file) ম্যানিফেস্ট ক্যাশ করবে (৩০ মিনিট মেয়াদ)
const manifestCache = new Map<string, { content: string; expiresAt: number }>();



export async function GET(
  request: NextRequest,
  props: { params: Promise<{ videoId: string }> },
) {
  try {
    if (!HLS_SECRET || !WORKER_DOMAIN) {
      return NextResponse.json(
        { error: "Server configuration missing." },
        { status: 500 },
      );
    }

    const { videoId } = await props.params;
    const searchParams = request.nextUrl.searchParams;
    const file = searchParams.get("file");
    const token = searchParams.get("token");

    if (!videoId || !file || !token) {
      return NextResponse.json(
        { error: "Missing required playback parameters." },
        { status: 400 },
      );
    }

    if (file.includes("..") || file.startsWith("/")) {
      return NextResponse.json(
        { error: "Invalid file path." },
        { status: 400 },
      );
    }

    // ১. Zero-DB JWT ভেরিফিকেশন
    let decoded: PlaybackTokenPayload;
    try {
      decoded = jwt.verify(token, HLS_SECRET) as PlaybackTokenPayload;
    } catch {
      return NextResponse.json(
        { error: "Invalid or expired playback token." },
        { status: 401 },
      );
    }

    if (decoded.videoId !== videoId || !decoded.folderKey) {
      return NextResponse.json({ error: "Token mismatch." }, { status: 403 });
    }

    const { folderKey, isEncrypted } = decoded;
    const cleanWorkerBase = WORKER_DOMAIN.replace(/\/$/, "");
    const targetPath = file.startsWith(folderKey)
      ? file
      : `${folderKey}/${file}`;
    const cdnTargetUrl = `${cleanWorkerBase}/${targetPath}?token=${encodeURIComponent(token)}`;

    // ২. Unencrypted বা নন-ম্যানিফেস্ট ফাইল সরাসরি CDN-এ রিডাইরেক্ট
    if (!isEncrypted || !file.endsWith(".m3u8")) {
      return NextResponse.redirect(cdnTargetUrl, {
        status: 307,
        headers: {
          "Cache-Control": "public, max-age=1800, s-maxage=1800",
        },
      });
    }

    // ৩. ইন-মেমরি ম্যানিফেস্ট ক্যাশ চেক (টোকেন-নিরপেক্ষ কী দিয়ে)
    const cacheKey = `${videoId}:${file}`;
    const now = Date.now();
    const cachedManifest = manifestCache.get(cacheKey);

    let rawManifestText: string;

    if (cachedManifest && cachedManifest.expiresAt > now) {
      rawManifestText = cachedManifest.content;
    } else {
      const upstreamRes = await fetch(cdnTargetUrl, {
        cache: "no-store",
      });

      if (!upstreamRes.ok) {
        return NextResponse.json(
          { error: "Failed to fetch encrypted stream manifest." },
          { status: upstreamRes.status },
        );
      }

      rawManifestText = await upstreamRes.text();

      // মেমোরি লিক রোধে সর্বোচ্চ ২০০টি ম্যানিফেস্ট ক্যাশ রাখা
      if (manifestCache.size >= 200) {
        const oldestKey = manifestCache.keys().next().value;
        if (oldestKey) manifestCache.delete(oldestKey);
      }

      manifestCache.set(cacheKey, {
        content: rawManifestText,
        expiresAt: now + 30 * 60 * 1000, // ৩০ মিনিট ক্যাশ
      });
    }

    // ৪. ম্যানিফেস্ট রি-রাইটিং (Key যাবে ডেডিকেটেড /key/ রাউটে, আর .ts সরাসরি R2/CDN-এ)
    const currentDir = file.includes("/")
      ? file.substring(0, file.lastIndexOf("/"))
      : "";

    const rewrittenManifest = rawManifestText
      .split("\n")
      .map((line) => {
        const trimmed = line.trim();
        if (!trimmed) return line;

        // #EXT-X-KEY লাইনকে সরাসরি আপনার ডেডিকেটেড Key Route-এ পয়েন্ট করা
        if (trimmed.startsWith("#EXT-X-KEY") && trimmed.includes('URI="')) {
          return trimmed.replace(
            /URI="([^"]+)"/,
            `URI="/api/v1/videos/key/${videoId}?token=${encodeURIComponent(token)}"`,
          );
        }

        // সেগমেন্ট ও সাব-প্লেলিস্ট প্রসেসিং
        if (!trimmed.startsWith("#")) {
          // যদি ইতিমধ্যে ফুল URL (যেমন R2 Presigned URL) থাকে, তবে একদম হাত দেবেন না
          if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
            return trimmed;
          }

          const relativeFile = currentDir
            ? `${currentDir}/${trimmed}`
            : trimmed;

          if (trimmed.endsWith(".m3u8")) {
            return `/api/v1/videos/playlist/${videoId}?file=${encodeURIComponent(relativeFile)}&token=${encodeURIComponent(token)}`;
          }

          const fullSegmentPath = relativeFile.startsWith(folderKey)
            ? relativeFile
            : `${folderKey}/${relativeFile}`;
          return `${cleanWorkerBase}/${fullSegmentPath}?token=${encodeURIComponent(token)}`;
        }

        return line;
      })
      .join("\n");

    return new NextResponse(rewrittenManifest, {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.apple.mpegurl",
        "Cache-Control": "private, max-age=1800",
      },
    });
  } catch (error) {
    console.error("HLS Playlist Proxy Error:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
