import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Media } from "@/models/media.model";
import { Person } from "@/models/person.model";
import { Playlist } from "@/models/playlist.model";
import { getStorageFileUrl } from "@/utils/url";
import { Types } from "mongoose";

export interface ISuggestionItem {
  id: string;
  name: string;
  slug: string;
  imageUrl: string | null;
  type: "media" | "person" | "playlist";
}

interface IMediaQueryResult {
  _id: Types.ObjectId;
  title: string;
  slug?: string;
  thumbnails?: { grid?: { key?: string }; selected?: { key?: string } };
}

interface IPersonQueryResult {
  _id: Types.ObjectId;
  name: string;
  slug?: string;
  media?: { avatar?: { key?: string }; coverImage?: { key?: string } };
}

interface IPlaylistQueryResult {
  _id: Types.ObjectId;
  name: string;
  slug?: string;
  media?: { logo?: { key?: string }; coverImage?: { key?: string } };
}

// ==========================================
// IN-MEMORY CACHE & RATE LIMITER
// ==========================================

interface CachedSuggestionEntry {
  data: ISuggestionItem[];
  expiresAt: number;
}

const suggestionCache = new Map<string, CachedSuggestionEntry>();
const CACHE_TTL_MS = 3 * 60 * 1000; // 3-minute cache TTL
const MAX_CACHE_ENTRIES = 2000;

const ipRateMap = new Map<string, { count: number; resetAt: number }>();
const RATE_WINDOW_MS = 60 * 1000; // 1-minute rate limit window
const MAX_REQ_PER_WINDOW = 60; // Max 60 search requests per minute per IP

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = ipRateMap.get(ip);

  if (!entry || entry.resetAt <= now) {
    if (ipRateMap.size > 10000) {
      ipRateMap.clear();
    }
    ipRateMap.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return false;
  }

  entry.count += 1;
  return entry.count > MAX_REQ_PER_WINDOW;
}

function escapeRegex(text: string): string {
  return text.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, "\\$&");
}

/**
 * Sanitizes and normalizes multi-word search queries safely (max 60 chars)
 * without truncating after the first word.
 */
function sanitizeSearchQuery(raw: string): string {
  return raw
    .replace(/[\x00-\x1F\x7F]/g, "") // Strip control characters
    .trim()
    .replace(/\s+/g, " ")
    .slice(0, 60)
    .trim();
}

export async function GET(request: NextRequest) {
  try {
    // 0. IP Rate Limit Check
    const clientIp =
      request.headers.get("cf-connecting-ip") ||
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      "unknown";

    if (isRateLimited(clientIp)) {
      return NextResponse.json(
        { statusCode: 429, error: "Too many requests", data: [] },
        { status: 429 },
      );
    }

    const searchParams = request.nextUrl.searchParams;
    const rawQuery = searchParams.get("q") || "";

    // 1. Preserve full multi-word phrase safely (e.g., "Angel Youngs", "Big Tits")
    const keyword = sanitizeSearchQuery(rawQuery);
    const normalizedKey = keyword.toLowerCase();

    // 2. Parse limit with NaN safety (capped between 1 and 10)
    const parsedLimit = Number.parseInt(searchParams.get("limit") || "6", 10);
    const limit = Number.isNaN(parsedLimit)
      ? 6
      : Math.min(Math.max(parsedLimit, 1), 10);

    // 3. Skip DB queries for inputs shorter than 2 characters
    if (normalizedKey.length < 2) {
      return NextResponse.json(
        { statusCode: 200, data: [] },
        {
          headers: {
            "Cache-Control": "public, max-age=60, s-maxage=300",
          },
        },
      );
    }

    // 4. In-memory cache lookup (0ms response for repeated or bot queries)
    const cacheKey = `${normalizedKey}:${limit}`;
    const now = Date.now();
    const cached = suggestionCache.get(cacheKey);
    if (cached) {
      if (cached.expiresAt > now) {
        return NextResponse.json(
          { statusCode: 200, data: cached.data },
          {
            headers: {
              "Cache-Control":
                "public, max-age=60, s-maxage=300, stale-while-revalidate=600",
            },
          },
        );
      }
      suggestionCache.delete(cacheKey);
    }

    await connectDB();

    const sanitizedKeyword = escapeRegex(normalizedKey);
    const regex = new RegExp(sanitizedKeyword, "i");

    const mediaLimit = Math.ceil(limit * 0.6);
    const secondaryLimit = Math.max(2, Math.floor(limit * 0.4));
    const metricField =
      process.env.POPULAR_SORT_MODE === "real" ? "views.real" : "views.initial";

    // 5. Parallel DB queries with proper sorting and maxTimeMS guard
    const [mediaResults, personResults, playlistResults] = await Promise.all([
      Media.find({
        isDeleted: false,
        status: "published",
        $or: [
          { title: { $regex: regex } },
          { "category.name": { $regex: regex } },
          { "tags.name": { $regex: regex } },
        ],
      })
        .select("_id title slug thumbnails.grid.key thumbnails.selected.key")
        .sort({ [metricField]: -1, createdAt: -1 })
        .limit(mediaLimit)
        .maxTimeMS(2000)
        .lean<IMediaQueryResult[]>(),

      Person.find({
        isDeleted: false,
        status: "active",
        name: { $regex: regex },
      })
        .select("_id name slug media.avatar.key media.coverImage.key")
        .sort({ priority: -1, name: 1 })
        .limit(secondaryLimit)
        .maxTimeMS(2000)
        .lean<IPersonQueryResult[]>(),

      Playlist.find({
        isDeleted: false,
        status: "active",
        isPublic: { $ne: false },
        name: { $regex: regex },
      })
        .select("_id name slug media.logo.key media.coverImage.key")
        .sort({ priority: -1, name: 1 })
        .limit(secondaryLimit)
        .maxTimeMS(2000)
        .lean<IPlaylistQueryResult[]>(),
    ]);

    const suggestions: ISuggestionItem[] = [];

    if (Array.isArray(personResults)) {
      for (const person of personResults) {
        if (!person.slug) continue;
        const key =
          person.media?.avatar?.key || person.media?.coverImage?.key || null;
        suggestions.push({
          id: person._id.toString(),
          name: person.name,
          slug: person.slug,
          imageUrl: getStorageFileUrl(key),
          type: "person",
        });
      }
    }

    if (Array.isArray(playlistResults)) {
      for (const playlist of playlistResults) {
        if (!playlist.slug) continue;
        const key =
          playlist.media?.logo?.key || playlist.media?.coverImage?.key || null;
        suggestions.push({
          id: playlist._id.toString(),
          name: playlist.name,
          slug: playlist.slug,
          imageUrl: getStorageFileUrl(key),
          type: "playlist",
        });
      }
    }

    if (Array.isArray(mediaResults)) {
      for (const media of mediaResults) {
        if (!media.slug) continue;
        const key =
          media.thumbnails?.grid?.key ||
          media.thumbnails?.selected?.key ||
          null;
        suggestions.push({
          id: media._id.toString(),
          name: media.title,
          slug: media.slug,
          imageUrl: getStorageFileUrl(key),
          type: "media",
        });
      }
    }

    const finalData = suggestions.slice(0, limit);

    // 6. Cache results (including empty arrays) in memory for 3 minutes
    if (suggestionCache.size >= MAX_CACHE_ENTRIES) {
      const oldestKey = suggestionCache.keys().next().value;
      if (oldestKey) suggestionCache.delete(oldestKey);
    }
    suggestionCache.set(cacheKey, {
      data: finalData,
      expiresAt: Date.now() + CACHE_TTL_MS,
    });

    return NextResponse.json(
      {
        statusCode: 200,
        data: finalData,
      },
      {
        headers: {
          "Cache-Control":
            "public, max-age=60, s-maxage=300, stale-while-revalidate=600",
        },
      },
    );
  } catch (error) {
    console.error("Production Error - Search Suggestions Service:", error);
    return NextResponse.json(
      { statusCode: 500, error: "Internal Server Error", data: [] },
      { status: 500 },
    );
  }
}
