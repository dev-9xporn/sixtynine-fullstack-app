import { unstable_cache } from "next/cache";
import { Media } from "@/models/media.model";
import { Person } from "@/models/person.model";
import { Playlist } from "@/models/playlist.model";
import { Category } from "@/models/category.model";
import type { IMedia } from "@/schemas/media.schema";
import { getHighestQuality } from "@/utils/video-quality";
import { formatDuration } from "@/utils/format-duration";
import { connectDB } from "@/lib/db";
import { getStorageFileUrl } from "@/utils/url";
import {
  VideoSortBy,
  type GetGridPaginatedVideosOptions,
  type GridPaginatedVideosResponse,
  type IVideoCard,
  type IReferenceItem,
} from "@/types/video.types";
import { cleanFilenameToTitle } from "@/utils/formatFilename";
import { toTitleCase } from "@/utils/formatString";
import { calculateMetric } from "@/utils/metrics";
import { CACHE_TAGS } from "@/constants/cacheTags";
import { isValidSlug } from "@/lib/slug-cache";

// =========================================================================
// 1. TYPES, ENUMS & SORT CONFIGURATION
// =========================================================================

export { VideoSortBy };

type PopulatedMedia = Omit<IMedia, "persons" | "playlists"> & {
  _id: { toString(): string };
  persons: Array<{ _id: { toString(): string }; name: string; slug?: string }>;
  playlists: Array<{
    _id: { toString(): string };
    name: string;
    slug?: string;
  }>;
};

// Prevent deep-pagination (large skip) database abuse
const MAX_PAGE_NUMBER = 500;
const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;

// In-memory negative cache to block repeated queries for non-existent tag slugs
const invalidTagSlugs = new Map<string, number>();
const INVALID_TAG_TTL_MS = 10 * 60 * 1000; // 10 minutes
const MAX_INVALID_TAGS = 5000;

// Uses "initial" seed metrics by default; set POPULAR_SORT_MODE=real in env to sort by live traffic
const METRIC_FIELD =
  process.env.POPULAR_SORT_MODE === "real" ? "real" : "initial";

const SORT_QUERY_MAP: Record<VideoSortBy, Record<string, 1 | -1>> = {
  [VideoSortBy.LATEST]: { updatedAt: -1, createdAt: -1 },
  [VideoSortBy.TRENDING]: {
    [`views.${METRIC_FIELD}`]: -1,
    [`likes.${METRIC_FIELD}`]: -1,
    updatedAt: -1,
  },
  [VideoSortBy.MOST_VIEWED]: { [`views.${METRIC_FIELD}`]: -1, updatedAt: -1 },
  [VideoSortBy.MOST_LIKED]: { [`likes.${METRIC_FIELD}`]: -1, updatedAt: -1 },
  [VideoSortBy.LONGEST]: { duration: -1, updatedAt: -1 },
  [VideoSortBy.SHORTEST]: { duration: 1, updatedAt: -1 },
  [VideoSortBy.OLDEST]: { createdAt: 1 },
};

/**
 * Resolves a valid sort enum into a MongoDB sort specification,
 * defaulting to `LATEST` if unrecognized.
 */
function resolveSortQuery(
  sortBy?: VideoSortBy | string,
): Record<string, 1 | -1> {
  if (sortBy && sortBy in SORT_QUERY_MAP) {
    return SORT_QUERY_MAP[sortBy as VideoSortBy];
  }
  return SORT_QUERY_MAP[VideoSortBy.LATEST];
}

/**
 * Escapes special regular expression characters in user-supplied search strings.
 */
function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// =========================================================================
// 2. DIRECT DB QUERY FUNCTION
// =========================================================================

/**
 * Executes the paginated video query directly against MongoDB.
 * Throws on database failure so errors are not stored in `unstable_cache`.
 */
const fetchGridVideosFromDB = async (
  options: GetGridPaginatedVideosOptions,
): Promise<GridPaginatedVideosResponse> => {
  await connectDB();

  const {
    categorySlug,
    personSlug,
    playlistSlug,
    tagSlug,
    searchQuery,
    selectedType,
    selectedSlug,
    sortBy = VideoSortBy.LATEST,
    limit = 12,
    page = 1,
    excludeId,
  } = options;

  const skip = (page - 1) * limit;
  const emptyResult: GridPaginatedVideosResponse = {
    videos: [],
    currentPage: page,
    totalPages: 0,
    totalVideos: 0,
    limit,
  };

  const filterQuery: Record<string, unknown> = {
    status: "published",
    isDeleted: false,
  };

  if (excludeId && OBJECT_ID_REGEX.test(excludeId)) {
    filterQuery._id = { $ne: excludeId };
  }

  // 1. Selected suggestion / dropdown entity filter
  if (selectedType && selectedSlug) {
    if (selectedType === "category") {
      const category = await Category.findOne({ slug: selectedSlug })
        .select("_id")
        .lean();
      if (!category) return emptyResult;
      filterQuery["category.id"] = category._id;
    } else if (selectedType === "person") {
      const person = await Person.findOne({ slug: selectedSlug })
        .select("_id")
        .lean();
      if (!person) return emptyResult;
      filterQuery.persons = person._id;
    } else if (selectedType === "playlist") {
      const playlist = await Playlist.findOne({ slug: selectedSlug })
        .select("_id")
        .lean();
      if (!playlist) return emptyResult;
      filterQuery.playlists = playlist._id;
    } else if (selectedType === "media") {
      filterQuery.slug = selectedSlug;
    }
  }
  // 2. Direct route / filter parameters
  else {
    if (categorySlug && categorySlug !== "all") {
      const category = await Category.findOne({ slug: categorySlug })
        .select("_id")
        .lean();
      if (!category) return emptyResult;
      filterQuery["category.id"] = category._id;
    }

    if (tagSlug) {
      filterQuery["tags.slug"] = tagSlug;
    }

    if (searchQuery) {
      filterQuery.title = { $regex: escapeRegex(searchQuery), $options: "i" };
    }

    if (personSlug) {
      const person = await Person.findOne({ slug: personSlug })
        .select("_id")
        .lean();
      if (!person) return emptyResult;
      filterQuery.persons = person._id;
    }

    if (playlistSlug) {
      const playlist = await Playlist.findOne({ slug: playlistSlug })
        .select("_id")
        .lean();
      if (!playlist) return emptyResult;
      filterQuery.playlists = playlist._id;
    }
  }

  const sortQuery = resolveSortQuery(sortBy);

  const [totalVideos, mediaListRaw] = await Promise.all([
    Media.countDocuments(filterQuery).maxTimeMS(2000),
    Media.find(filterQuery)
      .maxTimeMS(2000)
      .sort(sortQuery)
      .skip(skip)
      .limit(limit)
      .select(
        "_id title slug views likes badgeText activeResolutions duration thumbnails.grid.key previewVideo.selected.key persons playlists",
      )
      .populate({ path: "persons", select: "_id name slug" })
      .populate({ path: "playlists", select: "_id name slug" })
      .lean(),
  ]);

  const totalPages = Math.ceil(totalVideos / limit);
  const mediaList = mediaListRaw as unknown as PopulatedMedia[];

  const videos: IVideoCard[] = mediaList.map((media) => {
    const resolutions = media.activeResolutions;
    const quality =
      Array.isArray(resolutions) && resolutions.length > 0
        ? getHighestQuality(resolutions)
        : null;

    const models: IReferenceItem[] = Array.isArray(media.persons)
      ? media.persons.map((p) => ({
          id: p._id.toString(),
          name: toTitleCase(p.name),
          slug: p.slug || "",
        }))
      : [];

    const studios: IReferenceItem[] = Array.isArray(media.playlists)
      ? media.playlists.map((pl) => ({
          id: pl._id.toString(),
          name: toTitleCase(pl.name),
          slug: pl.slug || "",
        }))
      : [];

    const baseCleanTitle = cleanFilenameToTitle(media.title);

    return {
      id: media._id.toString(),
      title: baseCleanTitle,
      slug: media.slug || "",
      views: calculateMetric(media.views),
      likes: calculateMetric(media.likes),
      badgeText: toTitleCase(media.badgeText || ""),
      quality: quality || null,
      duration: media.duration,
      formattedDuration: formatDuration(media.duration),
      thumbnailUrl: getStorageFileUrl(media.thumbnails?.grid?.key || null),
      previewVideoUrl: getStorageFileUrl(
        media.previewVideo?.selected?.key || null,
      ),
      studios,
      models,
    };
  });

  return {
    videos,
    currentPage: page,
    totalPages,
    totalVideos,
    limit,
  };
};

// =========================================================================
// 3. CACHED WRAPPER WITH NORMALIZATION & SAFE FALLBACK
// =========================================================================

const getCachedGridVideos = unstable_cache(
  async (normalizedOptions: GetGridPaginatedVideosOptions) => {
    return fetchGridVideosFromDB(normalizedOptions);
  },
  ["grid-videos"],
  {
    revalidate: 60, // Cache video directory pages for 60 seconds
    tags: [CACHE_TAGS.VIDEOS],
  },
);

/**
 * Fetches paginated video cards with normalized parameters, slug pre-validation,
 * negative tag caching, and granular tag-based Next.js caching.
 */
export async function getGridVideos(
  options: Omit<GetGridPaginatedVideosOptions, "searchQuery"> = {},
): Promise<GridPaginatedVideosResponse> {
  const rawPage = Math.max(1, Math.floor(options.page || 1));
  const rawLimit = Math.min(Math.max(1, Math.floor(options.limit || 12)), 100);

  const validSortBy =
    options.sortBy && Object.values(VideoSortBy).includes(options.sortBy)
      ? options.sortBy
      : VideoSortBy.LATEST;

  const normalizedOptions: GetGridPaginatedVideosOptions = {
    categorySlug:
      options.categorySlug?.trim().toLowerCase().slice(0, 150) || undefined,
    personSlug:
      options.personSlug?.trim().toLowerCase().slice(0, 150) || undefined,
    playlistSlug:
      options.playlistSlug?.trim().toLowerCase().slice(0, 150) || undefined,
    tagSlug: options.tagSlug?.trim().toLowerCase().slice(0, 100) || undefined,
    selectedType: options.selectedType || undefined,
    selectedSlug:
      options.selectedSlug?.trim().toLowerCase().slice(0, 150) || undefined,
    sortBy: validSortBy,
    limit: rawLimit,
    page: rawPage,
    excludeId:
      options.excludeId && OBJECT_ID_REGEX.test(options.excludeId.trim())
        ? options.excludeId.trim()
        : undefined,
  };

  const emptyResponse: GridPaginatedVideosResponse = {
    videos: [],
    currentPage: rawPage,
    totalPages: 0,
    totalVideos: 0,
    limit: rawLimit,
  };

  if (rawPage > MAX_PAGE_NUMBER) {
    return emptyResponse;
  }

  // Short-circuit known invalid tag slugs to avoid unnecessary DB round-trips
  if (normalizedOptions.tagSlug) {
    const now = Date.now();
    const blockedUntil = invalidTagSlugs.get(normalizedOptions.tagSlug);
    if (blockedUntil) {
      if (blockedUntil > now) return emptyResponse;
      invalidTagSlugs.delete(normalizedOptions.tagSlug);
    }
  }

  // Pre-validate entity slugs against the in-memory slug cache before hitting the DB
  const slugChecks: Promise<boolean>[] = [];

  if (
    normalizedOptions.categorySlug &&
    normalizedOptions.categorySlug !== "all"
  ) {
    slugChecks.push(isValidSlug("category", normalizedOptions.categorySlug));
  }
  if (normalizedOptions.personSlug) {
    slugChecks.push(isValidSlug("person", normalizedOptions.personSlug));
  }
  if (normalizedOptions.playlistSlug) {
    slugChecks.push(isValidSlug("playlist", normalizedOptions.playlistSlug));
  }
  if (normalizedOptions.selectedType && normalizedOptions.selectedSlug) {
    slugChecks.push(
      isValidSlug(
        normalizedOptions.selectedType,
        normalizedOptions.selectedSlug,
      ),
    );
  }

  if (slugChecks.length > 0) {
    const results = await Promise.all(slugChecks);
    if (results.some((isValid) => !isValid)) {
      return emptyResponse;
    }
  }

  try {
    const result = await getCachedGridVideos(normalizedOptions);

    // Record empty page-1 tag lookups in the bounded negative cache
    if (
      normalizedOptions.tagSlug &&
      result.totalVideos === 0 &&
      rawPage === 1
    ) {
      if (invalidTagSlugs.size >= MAX_INVALID_TAGS) {
        const oldestKey = invalidTagSlugs.keys().next().value;
        if (oldestKey) invalidTagSlugs.delete(oldestKey);
      }
      invalidTagSlugs.set(
        normalizedOptions.tagSlug,
        Date.now() + INVALID_TAG_TTL_MS,
      );
    }

    return result;
  } catch (error) {
    console.error("Failed to fetch paginated videos:", error);
    return emptyResponse;
  }
}

// =========================================================================
// 4. DEDICATED SEARCH FUNCTION (Bypasses Shared Grid Cache)
// =========================================================================

/**
 * Executes an uncached video title search so arbitrary user queries
 * do not pollute the shared `unstable_cache` keyspace.
 */
export async function searchGridVideos(options: {
  query: string;
  page?: number;
  limit?: number;
  sortBy?: VideoSortBy;
}): Promise<GridPaginatedVideosResponse> {
  const cleanQuery =
    options.query?.trim().replace(/\s+/g, " ").slice(0, 80).trim() || "";

  const page = Math.max(1, Math.floor(options.page || 1));
  const limit = Math.min(Math.max(1, Math.floor(options.limit || 12)), 100);

  if (cleanQuery.length < 2 || page > MAX_PAGE_NUMBER) {
    return {
      videos: [],
      currentPage: page,
      totalPages: 0,
      totalVideos: 0,
      limit,
    };
  }

  try {
    return await fetchGridVideosFromDB({
      searchQuery: cleanQuery,
      page,
      limit,
      sortBy: options.sortBy ?? VideoSortBy.LATEST,
    });
  } catch (error) {
    console.error("Failed to search videos:", error);
    return {
      videos: [],
      currentPage: page,
      totalPages: 0,
      totalVideos: 0,
      limit,
    };
  }
}
