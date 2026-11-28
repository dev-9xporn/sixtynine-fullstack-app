import { unstable_cache } from "next/cache";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { Playlist } from "@/models/playlist.model";
import { Media } from "@/models/media.model";
import { getStorageFileUrl } from "@/utils/url";
import type {
  GridPaginatedStudiosResponse,
  IStudioCard,
  IStudioProfile,
} from "@/types/studio.type";
import { getGridVideos } from "./video.service";
import { toTitleCase } from "@/utils/formatString";
import { SITE_CONFIG } from "@/constants/siteConfig";
import { CACHE_TAGS } from "@/constants/cacheTags";
import { isValidSlug } from "@/lib/slug-cache";

// =========================================================================
// 1. TYPES & SECURITY HELPERS
// =========================================================================

export interface GetGridStudiosOptions {
  limit?: number;
  page?: number;
  letter?: string;
}

export interface GetStudioProfileOptions {
  slug: string;
  page?: number;
  limit?: number;
}

export type StudioHeaderData = Omit<
  IStudioProfile,
  "videos" | "totalVideos"
> & {
  createdAt?: string;
  seo?: {
    metaTitle: string;
    metaDescription: string;
    keywords: string[];
  };
};

// Prevent deep-pagination (large skip) database abuse
const MAX_PAGE_NUMBER = 500;

/**
 * Escapes special regular expression characters in user-derived filter strings.
 */
function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// =========================================================================
// 2. DIRECT DB QUERY: GRID STUDIOS (Throws on DB error so failures aren't cached)
// =========================================================================

const fetchGridStudiosFromDB = async (
  options: Required<GetGridStudiosOptions>,
): Promise<GridPaginatedStudiosResponse> => {
  await connectDB();

  const { limit, page, letter } = options;
  const skip = (page - 1) * limit;

  // Use `$ne: false` so legacy studio documents missing `isActive` or `isPublic` remain visible
  const query: Record<string, unknown> = {
    isDeleted: false,
    status: "active",
    isActive: { $ne: false },
    isPublic: { $ne: false },
  };

  if (letter && letter !== "ALL") {
    if (letter === "#") {
      query.name = { $regex: /^[^a-zA-Z]/ };
    } else {
      query.name = { $regex: `^${escapeRegex(letter)}`, $options: "i" };
    }
  }

  const [totalVideos, playlists] = await Promise.all([
    Playlist.countDocuments(query).maxTimeMS(2000),
    Playlist.find(query)
      .maxTimeMS(2000)
      .sort({ priority: -1, name: 1 })
      .skip(skip)
      .limit(limit)
      .select("_id name slug media isFeatured isTrending")
      .lean(),
  ]);

  if (!playlists.length) {
    return {
      studios: [],
      currentPage: page,
      totalPages: 0,
      totalVideos: 0,
      limit,
    };
  }

  const playlistIds = playlists.map(
    (playlist) => new Types.ObjectId(playlist._id.toString()),
  );

  // Aggregate published video counts per studio in a single query
  const mediaStats = await Media.aggregate([
    {
      $match: {
        playlists: { $in: playlistIds },
        status: "published",
        isDeleted: false,
      },
    },
    { $unwind: "$playlists" },
    { $match: { playlists: { $in: playlistIds } } },
    {
      $group: {
        _id: "$playlists",
        videoCount: { $sum: 1 },
      },
    },
  ]).option({ maxTimeMS: 2500 });

  const statsMap = new Map<string, { videoCount: number }>();
  mediaStats.forEach((item) => {
    if (item._id) {
      statsMap.set(item._id.toString(), {
        videoCount: item.videoCount,
      });
    }
  });

  const formattedStudios: IStudioCard[] = playlists.map((playlist) => {
    const stats = statsMap.get(playlist._id.toString()) || {
      videoCount: 0,
    };

    return {
      id: playlist._id.toString(),
      name: toTitleCase(playlist.name),
      slug: playlist.slug || "",
      logo: getStorageFileUrl(playlist.media?.logo?.key || null) || "",
      videoCount: stats.videoCount,
      isFeatured: Boolean(playlist.isFeatured),
      isTrending: Boolean(playlist.isTrending),
    };
  });

  return {
    studios: formattedStudios,
    currentPage: page,
    totalPages: Math.ceil(totalVideos / limit) || 1,
    totalVideos,
    limit,
  };
};

// =========================================================================
// 3. CACHED WRAPPER: GET GRID STUDIOS
// =========================================================================

const getCachedGridStudios = unstable_cache(
  fetchGridStudiosFromDB,
  ["studios-grid"],
  {
    revalidate: 300, // Cache studio directory pages for 5 minutes
    tags: [CACHE_TAGS.STUDIOS, CACHE_TAGS.VIDEOS],
  },
);

/**
 * Fetches a paginated, alphabetically filterable list of active studios.
 */
export const getGridStudios = async (
  options: GetGridStudiosOptions = {},
): Promise<GridPaginatedStudiosResponse> => {
  const rawLetter =
    typeof options.letter === "string"
      ? options.letter.trim().toUpperCase()
      : "ALL";
  const normalizedLetter =
    rawLetter === "ALL" || rawLetter === "#" || /^[A-Z0-9]$/.test(rawLetter)
      ? rawLetter
      : "ALL";

  const normalizedOptions: Required<GetGridStudiosOptions> = {
    limit: Math.min(Math.max(1, Math.floor(options.limit || 24)), 100),
    page: Math.max(1, Math.floor(options.page || 1)),
    letter: normalizedLetter,
  };

  if (normalizedOptions.page > MAX_PAGE_NUMBER) {
    return {
      studios: [],
      currentPage: normalizedOptions.page,
      totalPages: 0,
      totalVideos: 0,
      limit: normalizedOptions.limit,
    };
  }

  try {
    return await getCachedGridStudios(normalizedOptions);
  } catch (error) {
    console.error("Failed to fetch grid studios:", error);
    return {
      studios: [],
      currentPage: normalizedOptions.page,
      totalPages: 0,
      totalVideos: 0,
      limit: normalizedOptions.limit,
    };
  }
};

// =========================================================================
// 4. DIRECT DB QUERY: STUDIO PROFILE HEADER (Includes Dynamic SEO Fallbacks)
// =========================================================================

const fetchStudioHeaderFromDB = async (
  slug: string,
): Promise<StudioHeaderData | null> => {
  await connectDB();

  const studio = await Playlist.findOne({
    slug: slug.toLowerCase(),
    isDeleted: false,
    status: "active",
  })
    .maxTimeMS(2000)
    .select(
      "_id name slug description isPublic isActive media metadata seo createdAt",
    )
    .lean();

  if (!studio) return null;

  const siteName = SITE_CONFIG.name;
  const formattedName = toTitleCase(studio.name);

  // 1. Dynamic SEO title fallback
  const fallbackTitle = `${formattedName} - Official Studio Channel & Full HD Videos | ${siteName}`;

  // 2. Dynamic SEO description fallback
  const cleanDescription = studio.description?.trim();
  const fallbackDescription = cleanDescription
    ? cleanDescription.length > 160
      ? `${cleanDescription.slice(0, 157)}...`
      : cleanDescription
    : `Watch full-length HD & 4K scenes from ${formattedName}. Explore all official releases, exclusive studio videos, and latest updates on ${siteName}.`;

  // 3. Dynamic SEO keywords fallback
  const autoKeywords = Array.from(
    new Set(
      [
        formattedName,
        `${formattedName} videos`,
        `${formattedName} studio`,
        `${formattedName} 4K`,
        `${formattedName} HD`,
        `${formattedName} ${siteName}`,
        `${siteName} studios`,
      ].filter(Boolean),
    ),
  );

  return {
    id: String(studio._id),
    slug: studio.slug || "",
    name: formattedName,
    description: cleanDescription || "",
    isPublic: studio.isPublic !== false && studio.isActive !== false,
    createdAt: studio.createdAt
      ? new Date(studio.createdAt).toISOString()
      : undefined,
    seo: {
      metaTitle: studio.seo?.metaTitle?.trim() || fallbackTitle,
      metaDescription:
        studio.seo?.metaDescription?.trim() || fallbackDescription,
      keywords:
        studio.seo?.keywords && studio.seo.keywords.length > 0
          ? studio.seo.keywords
          : autoKeywords,
    },
    media: {
      logo: {
        url: getStorageFileUrl(studio.media?.logo?.key || null) || null,
      },
      coverImage: {
        url: getStorageFileUrl(studio.media?.coverImage?.key || null) || null,
      },
    },
  };
};

// =========================================================================
// 5. CACHED WRAPPERS: HEADER (FOR SEO) & FULL STUDIO PROFILE DETAILS
// =========================================================================

/**
 * Internal cached reader invoked only after slug validation succeeds.
 */
async function readCachedStudioHeader(
  normalizedSlug: string,
): Promise<StudioHeaderData | null> {
  const getCachedStudioHeader = unstable_cache(
    fetchStudioHeaderFromDB,
    ["studio-profile-header"],
    {
      revalidate: 3600,
      tags: [CACHE_TAGS.STUDIOS, CACHE_TAGS.studioProfile(normalizedSlug)],
    },
  );

  try {
    return await getCachedStudioHeader(normalizedSlug);
  } catch (error) {
    console.error(
      `Failed to fetch studio header for slug "${normalizedSlug}":`,
      error,
    );
    return null;
  }
}

/**
 * Lightweight cached lookup for studio metadata and OpenGraph tags
 * without querying the paginated video collection.
 */
export const getStudioHeaderBySlug = async (
  slug: string,
): Promise<StudioHeaderData | null> => {
  if (typeof slug !== "string") return null;
  const normalizedSlug = slug.trim().toLowerCase();

  if (!normalizedSlug || normalizedSlug.length > 200) {
    return null;
  }

  const valid = await isValidSlug("playlist", normalizedSlug);
  if (!valid) {
    return null;
  }

  return readCachedStudioHeader(normalizedSlug);
};

/**
 * Fetches full studio profile header details alongside paginated studio videos.
 */
export const getStudioProfileDetails = async (
  options: GetStudioProfileOptions,
): Promise<(IStudioProfile & StudioHeaderData) | null> => {
  if (!options || typeof options.slug !== "string") return null;

  const normalizedSlug = options.slug.trim().toLowerCase();
  const page = Math.max(1, Math.floor(options.page || 1));
  const limit = Math.min(Math.max(1, Math.floor(options.limit || 24)), 100);

  if (
    !normalizedSlug ||
    normalizedSlug.length > 200 ||
    page > MAX_PAGE_NUMBER
  ) {
    return null;
  }

  const valid = await isValidSlug("playlist", normalizedSlug);
  if (!valid) {
    return null;
  }

  try {
    const [studioHeader, videosResponse] = await Promise.all([
      readCachedStudioHeader(normalizedSlug),
      getGridVideos({
        playlistSlug: normalizedSlug,
        page,
        limit,
      }),
    ]);

    if (!studioHeader) {
      return null;
    }

    return {
      ...studioHeader,
      totalVideos: videosResponse.totalVideos,
      videos: videosResponse,
    };
  } catch (error) {
    console.error(
      `Failed to fetch studio profile details for slug "${normalizedSlug}":`,
      error,
    );
    return null;
  }
};
