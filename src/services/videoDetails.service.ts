import { unstable_cache } from "next/cache";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { Media } from "@/models/media.model";
import "@/models/videoAsset.model";
import "@/models/person.model";
import "@/models/playlist.model";
import type { IVideoDetails, IReferenceItem } from "@/types/video.types";
import type { IMedia } from "@/schemas/media.schema";
import { formatDuration } from "@/utils/format-duration";
import { getStorageFileUrl } from "@/utils/url";
import { toSlug } from "@/utils/toSlug";
import { toTitleCase } from "@/utils/formatString";
import { cleanFilenameToTitle } from "@/utils/formatFilename";
import { calculateMetric } from "@/utils/metrics";
import { SITE_CONFIG } from "@/constants/siteConfig";
import { CACHE_TAGS } from "@/constants/cacheTags";
import { isValidSlug } from "@/lib/slug-cache";
import { buildSeoVideoTitle, clampHtmlMetaTitle } from "@/utils/seoTitle";
import { cleanMetaDescription } from "@/utils/seoDescription";

// In-memory negative cache to block repeated invalid ObjectId lookups
const invalidObjectIds = new Map<string, number>();
const INVALID_ID_TTL_MS = 10 * 60 * 1000; // 10 minutes
const MAX_INVALID_IDS = 5000;

type PopulatedMediaData = Omit<
  IMedia,
  "persons" | "playlists" | "videoAssetId"
> & {
  persons?: Array<{
    _id: Types.ObjectId | string;
    name: string;
    slug: string;
  }>;
  playlists?: Array<{
    _id: Types.ObjectId | string;
    name: string;
    slug: string;
  }>;
  videoAssetId?: {
    _id: Types.ObjectId | string;
    hlsOutput?: { duration?: number; activeResolutions?: string[] };
  } | null;
};

export type ExtendedVideoDetails = IVideoDetails & {
  durationSeconds: number;
  createdAt?: string | null;
  seo: IVideoDetails["seo"] & {
    keywords: string[];
    canonicalUrl?: string | null;
  };
};

// =========================================================================
// 1. DIRECT DB QUERY FUNCTION
// =========================================================================

const fetchVideoDetailsFromDB = async (
  slugOrId: string,
): Promise<ExtendedVideoDetails | null> => {
  await connectDB();

  const isObjectId = /^[0-9a-fA-F]{24}$/.test(slugOrId);
  const query: Record<string, unknown> = isObjectId
    ? { _id: slugOrId, isDeleted: false, status: "published" }
    : { slug: slugOrId, isDeleted: false, status: "published" };

  const rawMedia = await Media.findOne(query)
    .maxTimeMS(2000)
    .populate({
      path: "persons",
      select: "name slug status isDeleted",
      match: { isDeleted: false, status: { $ne: "hidden" } },
    })
    .populate({
      path: "playlists",
      select: "name slug status isDeleted",
      match: { isDeleted: false, status: { $ne: "hidden" } },
    })
    .populate({
      path: "videoAssetId",
      select: "originalFile hlsOutput status",
    })
    .lean();

  if (!rawMedia) return null;

  const media = rawMedia as unknown as PopulatedMediaData;

  const category: IReferenceItem[] = (media.category || []).map((cat) => ({
    id: (cat.id || "").toString(),
    name: toTitleCase(cat.name),
    slug: cat.slug || toSlug(cat.name),
  }));

  const tags: IReferenceItem[] = (media.tags || []).map((tag) => ({
    id: (tag.id || "").toString(),
    name: toTitleCase(tag.name),
    slug: tag.slug || toSlug(tag.name),
  }));

  const studios: IReferenceItem[] = (media.playlists || []).map((p) => ({
    id: p._id.toString(),
    name: toTitleCase(p.name),
    slug: p.slug,
  }));

  const models: IReferenceItem[] = (media.persons || []).map((p) => ({
    id: p._id.toString(),
    name: toTitleCase(p.name),
    slug: p.slug,
  }));

  const videoAsset = media.videoAssetId;
  const rawSeconds = media?.duration || videoAsset?.hlsOutput?.duration || 0;
  const formattedDuration = formatDuration(rawSeconds);
  const cleanTitle = cleanFilenameToTitle(media.title);
  const siteName = SITE_CONFIG.name;

  // 1. Dynamic description fallback when database description is empty
  const rawDesc = media.description?.trim() || "";
  const modelText = models.length
    ? ` starring ${models.map((m) => m.name).join(", ")}`
    : "";
  const studioText = studios[0]?.name ? ` from ${studios[0].name}` : "";
  const generatedFallback = `Watch ${cleanTitle}${modelText}${studioText} in full HD & 4K on ${siteName}. Stream free adult videos across ${
    category.map((c) => c.name).join(", ") || "top categories"
  }.`;

  const resolvedMetaDescription = cleanMetaDescription({
    description: media.seo?.metaDescription?.trim() || rawDesc,
    fallback: generatedFallback,
    maxLength: 160,
  });

  // 2. Deduplicated SEO keywords prioritizing focusKeyword, tags, categories, models, and studios
  const autoKeywords = Array.from(
    new Set(
      [
        media.seo?.focusKeyword?.trim(),
        ...tags.map((t) => t.name),
        ...tags.slice(0, 8).map((t) => `${t.name} videos`),
        ...category.map((c) => c.name),
        ...category.map((c) => `${c.name} HD`),
        ...models.map((m) => m.name),
        ...studios.map((s) => s.name),
        `${siteName} videos`,
      ].filter((k): k is string => Boolean(k)),
    ),
  );

  // Prefer storage object key over raw URL so CDN domain changes propagate automatically
  const thumbnailSource =
    media.thumbnails?.selected?.key || media.thumbnails?.selected?.url || null;

  const resolvedQualities = media.activeResolutions?.length
    ? media.activeResolutions
    : videoAsset?.hlsOutput?.activeResolutions || [];

  const rawMetaTitle = media.seo?.metaTitle?.trim() || "";
  const normalizedMeta = rawMetaTitle.toLowerCase();
  const normalizedClean = cleanTitle.toLowerCase();

  const hasCustomMetaTitle =
    Boolean(rawMetaTitle) &&
    normalizedMeta !== normalizedClean &&
    !normalizedMeta.startsWith(`${normalizedClean} |`) &&
    !normalizedMeta.startsWith(`${normalizedClean} -`);

 const seoOptimizedTitle = hasCustomMetaTitle
    ? clampHtmlMetaTitle(rawMetaTitle, 58)
    : buildSeoVideoTitle({
        title: cleanTitle,
        models,
        studios,
        resolutions: resolvedQualities,
        maxLength: 58,
      });

  return {
    id: media._id?.toString() || "",
    slug: media.slug || media._id?.toString() || "",
    title: cleanTitle,
    description: rawDesc || generatedFallback,
    badgeText: toTitleCase(media.badgeText || ""),
    category,
    tags,
    studios,
    models,
    thumbnailUrl: getStorageFileUrl(thumbnailSource),
    videoId: videoAsset?._id ? videoAsset._id.toString() : "",
    quality: resolvedQualities,
    duration: formattedDuration || "",
    durationSeconds: rawSeconds,
    views: calculateMetric(media.views),
    likes: calculateMetric(media.likes),
    isFeatured: Boolean(media.isFeatured),
    releaseDate: media.releaseDate
      ? new Date(media.releaseDate).toISOString()
      : null,
    createdAt: media.createdAt ? new Date(media.createdAt).toISOString() : null,
    seo: {
      metaTitle: seoOptimizedTitle,
      metaDescription: resolvedMetaDescription,
      focusKeyword: media.seo?.focusKeyword || null,
      keywords: autoKeywords,
      canonicalUrl: media.seo?.canonicalUrl || null,
      isNoIndex: Boolean(media.seo?.isNoIndex),
    },
  };
};

// =========================================================================
// 2. CACHED WRAPPER WITH DYNAMIC TAGS & NEGATIVE CACHE GUARD
// =========================================================================

/**
 * Fetches full video details by slug or MongoDB ObjectId using `unstable_cache`
 * and in-memory negative caching to block invalid lookups.
 */
export const getVideoDetails = async (
  slugOrId: string,
): Promise<ExtendedVideoDetails | null> => {
  if (typeof slugOrId !== "string") {
    return null;
  }

  const normalizedSlugOrId = slugOrId.trim();

  if (!normalizedSlugOrId || normalizedSlugOrId.length > 200) {
    return null;
  }

  const isObjectId = /^[0-9a-fA-F]{24}$/.test(normalizedSlugOrId);
  const cacheKeyParam = normalizedSlugOrId.toLowerCase();

  if (isObjectId) {
    // Reject known non-existent ObjectIds before querying MongoDB or polluting cache
    const now = Date.now();
    const blockedUntil = invalidObjectIds.get(cacheKeyParam);
    if (blockedUntil) {
      if (blockedUntil > now) return null;
      invalidObjectIds.delete(cacheKeyParam);
    }
  } else {
    // Validate slug against the in-memory slug registry in O(1) time
    const valid = await isValidSlug("media", cacheKeyParam);
    if (!valid) {
      return null;
    }
  }

  const getCachedDetails = unstable_cache(
    fetchVideoDetailsFromDB,
    ["video-details"],
    {
      revalidate: 3600,
      tags: [CACHE_TAGS.VIDEO_DETAILS, CACHE_TAGS.videoWatch(cacheKeyParam)],
    },
  );

  try {
    const result = await getCachedDetails(cacheKeyParam);

    // Record missing ObjectIds in the negative cache for 10 minutes
    if (!result && isObjectId) {
      if (invalidObjectIds.size >= MAX_INVALID_IDS) {
        const oldestKey = invalidObjectIds.keys().next().value;
        if (oldestKey) invalidObjectIds.delete(oldestKey);
      }
      invalidObjectIds.set(cacheKeyParam, Date.now() + INVALID_ID_TTL_MS);
    }

    return result;
  } catch (error) {
    console.error(
      `Failed to fetch video details for (${cacheKeyParam}):`,
      error,
    );
    return null;
  }
};
