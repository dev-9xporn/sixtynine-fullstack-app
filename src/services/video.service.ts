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

const MAX_PAGE_NUMBER = 500;
const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;

const invalidTagSlugs = new Map<string, number>();
const INVALID_TAG_TTL_MS = 10 * 60 * 1000;
const MAX_INVALID_TAGS = 5000;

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

function resolveSortQuery(
  sortBy?: VideoSortBy | string,
): Record<string, 1 | -1> {
  if (sortBy && sortBy in SORT_QUERY_MAP) {
    return SORT_QUERY_MAP[sortBy as VideoSortBy];
  }
  return SORT_QUERY_MAP[VideoSortBy.LATEST];
}

function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// =========================================================================
// 1. DIRECT DB QUERY FUNCTION (Supports Title + Model + Studio + Category Search)
// =========================================================================

const fetchGridVideosFromDB = async (
  categorySlug: string,
  personSlug: string,
  playlistSlug: string,
  tagSlug: string,
  searchQuery: string,
  selectedType: string,
  selectedSlug: string,
  sortBy: VideoSortBy,
  limit: number,
  page: number,
  excludeId: string,
): Promise<GridPaginatedVideosResponse> => {
  await connectDB();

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

    // ✅ Multi-entity Search: Matches Title, Tags, Category, Model Name, or Studio Name
    if (searchQuery) {
      const regex = new RegExp(escapeRegex(searchQuery), "i");

      const [matchedPersons, matchedPlaylists] = await Promise.all([
        Person.find({
          isDeleted: false,
          status: "active",
          name: { $regex: regex },
        })
          .select("_id")
          .limit(20)
          .lean(),
        Playlist.find({
          isDeleted: false,
          status: "active",
          isPublic: { $ne: false },
          name: { $regex: regex },
        })
          .select("_id")
          .limit(20)
          .lean(),
      ]);

      const personIds = matchedPersons.map((p) => p._id);
      const playlistIds = matchedPlaylists.map((pl) => pl._id);

      const orConditions: Record<string, unknown>[] = [
        { title: { $regex: regex } },
        { "category.name": { $regex: regex } },
        { "tags.name": { $regex: regex } },
      ];

      if (personIds.length > 0) {
        orConditions.push({ persons: { $in: personIds } });
      }
      if (playlistIds.length > 0) {
        orConditions.push({ playlists: { $in: playlistIds } });
      }

      filterQuery.$or = orConditions;
    }
  }

  const sortQuery = resolveSortQuery(sortBy);

  const [totalVideos, mediaListRaw] = await Promise.all([
    Media.countDocuments(filterQuery).maxTimeMS(4000),
    Media.find(filterQuery)
      .maxTimeMS(4000)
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

    return {
      id: media._id.toString(),
      title: cleanFilenameToTitle(media.title),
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

// ✅ Primitive arguments guarantee deterministic cache keys in Next.js
const getCachedGridVideos = unstable_cache(
  fetchGridVideosFromDB,
  ["grid-videos-v2"],
  {
    revalidate: 60,
    tags: [CACHE_TAGS.VIDEOS],
  },
);

export async function getGridVideos(
  options: Omit<GetGridPaginatedVideosOptions, "searchQuery"> = {},
): Promise<GridPaginatedVideosResponse> {
  const rawPage = Math.max(1, Math.floor(options.page || 1));
  const rawLimit = Math.min(Math.max(1, Math.floor(options.limit || 12)), 100);

  const validSortBy =
    options.sortBy && Object.values(VideoSortBy).includes(options.sortBy)
      ? options.sortBy
      : VideoSortBy.LATEST;

  const categorySlug =
    options.categorySlug?.trim().toLowerCase().slice(0, 150) || "";
  const personSlug =
    options.personSlug?.trim().toLowerCase().slice(0, 150) || "";
  const playlistSlug =
    options.playlistSlug?.trim().toLowerCase().slice(0, 150) || "";
  const tagSlug = options.tagSlug?.trim().toLowerCase().slice(0, 100) || "";
  const selectedType = options.selectedType || "";
  const selectedSlug =
    options.selectedSlug?.trim().toLowerCase().slice(0, 150) || "";
  const excludeId =
    options.excludeId && OBJECT_ID_REGEX.test(options.excludeId.trim())
      ? options.excludeId.trim()
      : "";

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

  if (tagSlug) {
    const now = Date.now();
    const blockedUntil = invalidTagSlugs.get(tagSlug);
    if (blockedUntil) {
      if (blockedUntil > now) return emptyResponse;
      invalidTagSlugs.delete(tagSlug);
    }
  }

  const slugChecks: Promise<boolean>[] = [];

  if (categorySlug && categorySlug !== "all") {
    slugChecks.push(isValidSlug("category", categorySlug));
  }
  if (personSlug) {
    slugChecks.push(isValidSlug("person", personSlug));
  }
  if (playlistSlug) {
    slugChecks.push(isValidSlug("playlist", playlistSlug));
  }
  if (selectedType && selectedSlug) {
    slugChecks.push(isValidSlug(selectedType, selectedSlug));
  }

  if (slugChecks.length > 0) {
    const results = await Promise.all(slugChecks);
    if (results.some((isValid) => !isValid)) {
      return emptyResponse;
    }
  }

  try {
    const cacheKeyParts = [
      "grid-videos-v3",
      `cat:${categorySlug || "none"}`,
      `per:${personSlug || "none"}`,
      `pl:${playlistSlug || "none"}`,
      `tag:${tagSlug || "none"}`,
      `sel:${selectedType}:${selectedSlug || "none"}`,
      `sort:${validSortBy}`,
      `limit:${rawLimit}`,
      `page:${rawPage}`,
      `ex:${excludeId || "none"}`,
    ];

    const getCachedGrid = unstable_cache(fetchGridVideosFromDB, cacheKeyParts, {
      revalidate: 60,
      tags: [CACHE_TAGS.VIDEOS],
    });

    const result = await getCachedGrid(
      categorySlug,
      personSlug,
      playlistSlug,
      tagSlug,
      "",
      selectedType,
      selectedSlug,
      validSortBy,
      rawLimit,
      rawPage,
      excludeId,
    );

    if (tagSlug && result.totalVideos === 0 && rawPage === 1) {
      if (invalidTagSlugs.size >= MAX_INVALID_TAGS) {
        const oldestKey = invalidTagSlugs.keys().next().value;
        if (oldestKey) invalidTagSlugs.delete(oldestKey);
      }
      invalidTagSlugs.set(tagSlug, Date.now() + INVALID_TAG_TTL_MS);
    }

    return result;
  } catch (error) {
    console.error("Failed to fetch paginated videos:", error);
    return emptyResponse;
  }
}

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
    return await fetchGridVideosFromDB(
      "",
      "",
      "",
      "",
      cleanQuery,
      "",
      "",
      options.sortBy ?? VideoSortBy.LATEST,
      limit,
      page,
      "",
    );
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
