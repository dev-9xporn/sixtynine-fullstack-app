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

const MAX_PAGE_NUMBER = 500;

function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// =========================================================================
// 1. DIRECT DB QUERY: GRID STUDIOS (Optimized Aggregation)
// =========================================================================

const fetchGridStudiosFromDB = async (
  limit: number,
  page: number,
  letter: string,
): Promise<GridPaginatedStudiosResponse> => {
  await connectDB();
  const skip = (page - 1) * limit;

  const studioStats = await Media.aggregate([
    { $match: { status: "published", isDeleted: false } },
    { $project: { playlists: 1, _id: 0 } },
    { $unwind: "$playlists" },
    { $group: { _id: "$playlists", videoCount: { $sum: 1 } } },
  ]).option({ maxTimeMS: 5000 });

  if (!studioStats.length) {
    return {
      studios: [],
      currentPage: page,
      totalPages: 0,
      totalVideos: 0,
      limit,
    };
  }

  const statsMap = new Map<string, number>();
  const validPlaylistIds: Types.ObjectId[] = [];

  for (const item of studioStats) {
    if (item._id) {
      const idStr = item._id.toString();
      statsMap.set(idStr, item.videoCount);
      validPlaylistIds.push(new Types.ObjectId(idStr));
    }
  }

  const query: Record<string, unknown> = {
    _id: { $in: validPlaylistIds },
    isDeleted: false,
    status: "active",
    isActive: { $ne: false },
    isPublic: { $ne: false },
  };

  if (letter && letter !== "ALL") {
    query.name =
      letter === "#"
        ? { $regex: /^[^a-zA-Z]/ }
        : { $regex: `^${escapeRegex(letter)}`, $options: "i" };
  }

  const [totalStudios, playlists] = await Promise.all([
    Playlist.countDocuments(query).maxTimeMS(4000),
    Playlist.find(query)
      .maxTimeMS(4000)
      .sort({ priority: -1, name: 1 })
      .skip(skip)
      .limit(limit)
      .select("_id name slug media isFeatured isTrending")
      .lean(),
  ]);

  const formattedStudios: IStudioCard[] = playlists.map((playlist) => {
    const pIdStr = playlist._id.toString();
    return {
      id: pIdStr,
      name: toTitleCase(playlist.name),
      slug: playlist.slug || "",
      logo: getStorageFileUrl(playlist.media?.logo?.key || null) || "",
      videoCount: statsMap.get(pIdStr) ?? 0,
      isFeatured: Boolean(playlist.isFeatured),
      isTrending: Boolean(playlist.isTrending),
    };
  });

  return {
    studios: formattedStudios,
    currentPage: page,
    totalPages: Math.ceil(totalStudios / limit) || 1,
    totalVideos: totalStudios,
    limit,
  };
};

// ✅ Primitive arguments ensure deterministic cache keys in Next.js
const getCachedGridStudios = unstable_cache(
  fetchGridStudiosFromDB,
  ["studios-grid-v2"],
  {
    revalidate: 300,
    tags: [CACHE_TAGS.STUDIOS, CACHE_TAGS.VIDEOS],
  },
);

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

  const limit = Math.min(Math.max(1, Math.floor(options.limit || 24)), 100);
  const page = Math.max(1, Math.floor(options.page || 1));

  if (page > MAX_PAGE_NUMBER) {
    return {
      studios: [],
      currentPage: page,
      totalPages: 0,
      totalVideos: 0,
      limit,
    };
  }

  try {
    return await getCachedGridStudios(limit, page, normalizedLetter);
  } catch (error) {
    console.error("Failed to fetch grid studios:", error);
    return {
      studios: [],
      currentPage: page,
      totalPages: 0,
      totalVideos: 0,
      limit,
    };
  }
};

// =========================================================================
// 2. DIRECT DB QUERY: STUDIO PROFILE HEADER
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
    .maxTimeMS(4000)
    .select(
      "_id name slug description isPublic isActive media metadata seo createdAt",
    )
    .lean();

  if (!studio) return null;

  const siteName = SITE_CONFIG.name;
  const formattedName = toTitleCase(studio.name);

  const fallbackTitle = `${formattedName} - Official Studio Channel & Full HD Videos | ${siteName}`;
  const cleanDescription = studio.description?.trim();
  const fallbackDescription = cleanDescription
    ? cleanDescription.length > 160
      ? `${cleanDescription.slice(0, 157)}...`
      : cleanDescription
    : `Watch full-length HD & 4K scenes from ${formattedName}. Explore all official releases, exclusive studio videos, and latest updates on ${siteName}.`;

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

async function readCachedStudioHeader(
  normalizedSlug: string,
): Promise<StudioHeaderData | null> {
  const getCachedStudioHeader = unstable_cache(
    fetchStudioHeaderFromDB,
    ["studio-profile-header-v2", normalizedSlug],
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
