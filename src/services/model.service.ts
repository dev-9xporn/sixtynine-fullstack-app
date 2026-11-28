import { unstable_cache } from "next/cache";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { Person } from "@/models/person.model";
import { Media } from "@/models/media.model";
import type {
  GridPaginatedModelsResponse,
  IModelCard,
  IModelProfile,
} from "@/types/model.types";
import { getStorageFileUrl } from "@/utils/url";
import { getGridVideos } from "./video.service";
import { formatModelOrigin } from "@/utils/formatOrigin";
import { toTitleCase } from "@/utils/formatString";
import { SITE_CONFIG } from "@/constants/siteConfig";
import { CACHE_TAGS } from "@/constants/cacheTags";
import { isValidSlug } from "@/lib/slug-cache";

// =========================================================================
// 1. TYPES & SECURITY HELPERS
// =========================================================================

export interface GetGridModelsOptions {
  limit?: number;
  page?: number;
  letter?: string;
  gender?: string;
  sortBy?: "videoCount" | "priority" | "name" | "createdAt";
}

export interface GetModelProfileOptions {
  slug: string;
  page?: number;
  limit?: number;
}

export type ModelHeaderData = Omit<IModelProfile, "videos" | "totalVideos"> & {
  gender?: string;
  countryOfBirth?: string | null;
  nationality?: string[];
  aliases?: string[];
  socialLinks?: string[];
  createdAt?: string;
  seo?: {
    metaTitle: string | null;
    metaDescription: string | null;
    keywords: string[];
    isNoIndex: boolean;
  };
};

// Prevent deep-pagination (large skip) database abuse
const MAX_PAGE_NUMBER = 500;

const ALLOWED_GENDERS = new Set([
  "female",
  "male",
  "trans",
  "transgender",
  "non-binary",
  "other",
]);

const ALLOWED_SORT_BY = new Set([
  "videoCount",
  "priority",
  "name",
  "createdAt",
]);

/**
 * Escapes special regular expression characters in user-derived filter strings.
 */
function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// =========================================================================
// 2. DIRECT DB QUERY: GRID MODELS (Throws on DB error so failures aren't cached)
// =========================================================================

const fetchGridModelsFromDB = async (
  options: Required<Omit<GetGridModelsOptions, "gender">> & { gender?: string },
): Promise<GridPaginatedModelsResponse> => {
  await connectDB();

  const { limit, page, letter, gender, sortBy } = options;
  const skip = (page - 1) * limit;

  // Use `$ne: false` so legacy model documents missing `isActive` remain visible
  const personQuery: Record<string, unknown> = {
    isDeleted: false,
    status: "active",
    isActive: { $ne: false },
  };

  if (gender) personQuery.gender = gender;

  if (letter && letter !== "ALL") {
    if (letter === "#") {
      personQuery.name = { $regex: /^[^a-zA-Z]/ };
    } else {
      personQuery.name = { $regex: `^${escapeRegex(letter)}`, $options: "i" };
    }
  }

  // 1. Sort by total published video count
  if (sortBy === "videoCount") {
    const [topPersonStats, allPersons] = await Promise.all([
      Media.aggregate([
        {
          $match: {
            status: "published",
            isDeleted: false,
          },
        },
        { $unwind: "$persons" },
        {
          $group: {
            _id: "$persons",
            videoCount: { $sum: 1 },
          },
        },
      ]).option({ maxTimeMS: 2500 }),
      Person.find(personQuery)
        .maxTimeMS(2000)
        .select("_id name slug media isFeatured isTrending priority")
        .lean(),
    ]);

    const statsMap = new Map<string, number>();

    topPersonStats.forEach((item) => {
      if (item._id) {
        statsMap.set(item._id.toString(), item.videoCount);
      }
    });

    const formattedAll = allPersons.map((person) => {
      const pIdStr = person._id.toString();
      const videoCount = statsMap.get(pIdStr) ?? 0;

      return {
        priority: Number(person.priority) || 0,
        card: {
          id: pIdStr,
          name: toTitleCase(person.name),
          slug: person.slug || "",
          avatar: getStorageFileUrl(person.media?.avatar?.key || null) || "",
          videoCount,
          isFeatured: Boolean(person.isFeatured),
          isTrending: Boolean(person.isTrending),
        } satisfies IModelCard,
      };
    });

    // Sort by video count descending, with priority and alphabetical name as tie-breakers
    formattedAll.sort((a, b) => {
      if (b.card.videoCount !== a.card.videoCount) {
        return b.card.videoCount - a.card.videoCount;
      }
      if (b.priority !== a.priority) return b.priority - a.priority;
      return a.card.name.localeCompare(b.card.name);
    });

    const totalModels = formattedAll.length;
    const paginatedModels: IModelCard[] = formattedAll
      .slice(skip, skip + limit)
      .map((item) => item.card);

    return {
      models: paginatedModels,
      currentPage: page,
      totalPages: Math.ceil(totalModels / limit) || 1,
      totalVideos: totalModels,
      limit,
    };
  }

  // 2. Standard sorting (Priority, Name, CreatedAt)
  let sortOption: Record<string, 1 | -1> = { priority: -1, name: 1 };
  if (sortBy === "name") sortOption = { name: 1 };
  if (sortBy === "createdAt") sortOption = { createdAt: -1 };

  const [totalModels, persons] = await Promise.all([
    Person.countDocuments(personQuery).maxTimeMS(2000),
    Person.find(personQuery)
      .maxTimeMS(2000)
      .sort(sortOption)
      .skip(skip)
      .limit(limit)
      .select("_id name slug media isFeatured isTrending priority")
      .lean(),
  ]);

  if (!persons.length) {
    return {
      models: [],
      currentPage: page,
      totalPages: 0,
      totalVideos: 0,
      limit,
    };
  }

  const personObjectIds = persons.map(
    (person) => new Types.ObjectId(person._id.toString()),
  );

  const mediaStats = await Media.aggregate([
    {
      $match: {
        persons: { $in: personObjectIds },
        status: "published",
        isDeleted: false,
      },
    },
    { $unwind: "$persons" },
    { $match: { persons: { $in: personObjectIds } } },
    {
      $group: {
        _id: "$persons",
        videoCount: { $sum: 1 },
      },
    },
  ]).option({ maxTimeMS: 2500 });

  const statsMap = new Map<string, number>();

  mediaStats.forEach((item) => {
    if (item._id) {
      statsMap.set(item._id.toString(), item.videoCount);
    }
  });

  const formattedModels: IModelCard[] = persons.map((person) => {
    const pIdStr = person._id.toString();
    const videoCount = statsMap.get(pIdStr) ?? 0;

    return {
      id: pIdStr,
      name: toTitleCase(person.name),
      slug: person.slug || "",
      avatar: getStorageFileUrl(person.media?.avatar?.key || null) || "",
      videoCount,
      isFeatured: Boolean(person.isFeatured),
      isTrending: Boolean(person.isTrending),
    };
  });

  return {
    models: formattedModels,
    currentPage: page,
    totalPages: Math.ceil(totalModels / limit) || 1,
    totalVideos: totalModels,
    limit,
  };
};

// =========================================================================
// 3. CACHED WRAPPER: GET GRID MODELS
// =========================================================================

const getCachedGridModels = unstable_cache(
  fetchGridModelsFromDB,
  ["models-grid"],
  {
    revalidate: 300, // Cache model directory pages for 5 minutes
    tags: [CACHE_TAGS.MODELS, CACHE_TAGS.VIDEOS],
  },
);

/**
 * Fetches a paginated, filterable, and sortable list of active models.
 */
export const getGridModels = async (
  options: GetGridModelsOptions = {},
): Promise<GridPaginatedModelsResponse> => {
  const rawLetter =
    typeof options.letter === "string"
      ? options.letter.trim().toUpperCase()
      : "ALL";
  const normalizedLetter =
    rawLetter === "ALL" || rawLetter === "#" || /^[A-Z0-9]$/.test(rawLetter)
      ? rawLetter
      : "ALL";

  const rawGender =
    typeof options.gender === "string"
      ? options.gender.trim().toLowerCase()
      : undefined;
  const normalizedGender =
    rawGender && ALLOWED_GENDERS.has(rawGender) ? rawGender : undefined;

  const normalizedSortBy =
    options.sortBy && ALLOWED_SORT_BY.has(options.sortBy)
      ? options.sortBy
      : "priority";

  const normalizedOptions = {
    limit: Math.min(Math.max(1, Math.floor(options.limit || 24)), 100),
    page: Math.max(1, Math.floor(options.page || 1)),
    letter: normalizedLetter,
    gender: normalizedGender,
    sortBy: normalizedSortBy,
  } as const;

  if (normalizedOptions.page > MAX_PAGE_NUMBER) {
    return {
      models: [],
      currentPage: normalizedOptions.page,
      totalPages: 0,
      totalVideos: 0,
      limit: normalizedOptions.limit,
    };
  }

  try {
    return await getCachedGridModels(normalizedOptions);
  } catch (error) {
    console.error("Failed to fetch grid models:", error);
    return {
      models: [],
      currentPage: normalizedOptions.page,
      totalPages: 0,
      totalVideos: 0,
      limit: normalizedOptions.limit,
    };
  }
};

// =========================================================================
// 4. DIRECT DB QUERY: MODEL PROFILE HEADER (Includes Dynamic SEO Fallbacks)
// =========================================================================

const fetchModelHeaderFromDB = async (
  slug: string,
): Promise<ModelHeaderData | null> => {
  await connectDB();

  const person = await Person.findOne({
    slug: slug.toLowerCase(),
    isDeleted: false,
    status: "active",
    isActive: { $ne: false },
  })
    .maxTimeMS(2000)
    .select(
      "_id name slug knownFor bio gender dateOfBirth placeOfBirth countryOfBirth nationality aliases socialLinks seo media createdAt",
    )
    .lean();

  if (!person) return null;

  const siteName = SITE_CONFIG.name;
  const formattedName = toTitleCase(person.name);
  const formattedOrigin = formatModelOrigin({
    placeOfBirth: person.placeOfBirth || "",
    countryOfBirth: person.countryOfBirth || "",
    nationality: person.nationality,
  });

  // 1. Dynamic SEO title fallback
  const fallbackTitle = `${formattedName} - Official Profile, Bio & HD Videos | ${siteName}`;

  // 2. Dynamic SEO description fallback
  const cleanBio = person.bio?.trim();
  const fallbackDescription = cleanBio
    ? cleanBio.length > 160
      ? `${cleanBio.slice(0, 157)}...`
      : cleanBio
    : `Watch exclusive HD & 4K videos featuring ${formattedName}${
        formattedOrigin ? ` (${formattedOrigin})` : ""
      }. Explore full biography, latest releases, and verified profile on ${siteName}.`;

  // 3. Dynamic SEO keywords fallback
  const autoKeywords = Array.from(
    new Set(
      [
        formattedName,
        `${formattedName} videos`,
        `${formattedName} HD`,
        `${formattedName} ${siteName}`,
        ...(person.aliases || []).map((alias) => toTitleCase(alias)),
        ...(person.nationality || []),
        `${siteName} models`,
      ].filter(Boolean),
    ),
  );

  return {
    id: String(person._id),
    slug: person.slug || "",
    name: formattedName,
    knownFor: person.knownFor || "",
    bio: person.bio || null,
    gender: person.gender || undefined,
    dateOfBirth: person.dateOfBirth || null,
    countryOfBirth: person.countryOfBirth || null,
    nationality: person.nationality || [],
    aliases: person.aliases || [],
    socialLinks: person.socialLinks || [],
    createdAt: person.createdAt
      ? new Date(person.createdAt).toISOString()
      : undefined,
    seo: {
      metaTitle: person.seo?.metaTitle?.trim() || fallbackTitle,
      metaDescription:
        person.seo?.metaDescription?.trim() || fallbackDescription,
      keywords:
        person.seo?.keywords && person.seo.keywords.length > 0
          ? person.seo.keywords
          : autoKeywords,
      isNoIndex: Boolean(person.seo?.isNoIndex),
    },
    origin: formattedOrigin,
    media: {
      avatar: {
        url: getStorageFileUrl(person.media?.avatar?.key || null) || null,
      },
      coverImage: {
        url: getStorageFileUrl(person.media?.coverImage?.key || null) || null,
      },
    },
  };
};

// =========================================================================
// 5. CACHED WRAPPERS: HEADER (FOR SEO/SCHEMA) & FULL PROFILE DETAILS
// =========================================================================

/**
 * Internal cached reader invoked only after slug validation succeeds.
 */
async function readCachedModelHeader(
  normalizedSlug: string,
): Promise<ModelHeaderData | null> {
  const getCachedModelHeader = unstable_cache(
    fetchModelHeaderFromDB,
    ["model-profile-header"],
    {
      revalidate: 3600,
      tags: [CACHE_TAGS.MODELS, CACHE_TAGS.modelProfile(normalizedSlug)],
    },
  );

  try {
    return await getCachedModelHeader(normalizedSlug);
  } catch (error) {
    console.error(
      `Failed to fetch model header for slug "${normalizedSlug}":`,
      error,
    );
    return null;
  }
}

/**
 * Lightweight cached lookup for model metadata and Schema.org tags
 * without querying the paginated video collection.
 */
export const getModelHeaderBySlug = async (
  slug: string,
): Promise<ModelHeaderData | null> => {
  if (typeof slug !== "string") return null;
  const normalizedSlug = slug.trim().toLowerCase();

  if (!normalizedSlug || normalizedSlug.length > 200) {
    return null;
  }

  const valid = await isValidSlug("person", normalizedSlug);
  if (!valid) {
    return null;
  }

  return readCachedModelHeader(normalizedSlug);
};

/**
 * Fetches full model profile header details alongside paginated model videos.
 */
export const getModelProfileDetails = async (
  options: GetModelProfileOptions,
): Promise<(IModelProfile & ModelHeaderData) | null> => {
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

  const valid = await isValidSlug("person", normalizedSlug);
  if (!valid) {
    return null;
  }

  try {
    const [modelHeader, videosResponse] = await Promise.all([
      readCachedModelHeader(normalizedSlug),
      getGridVideos({
        personSlug: normalizedSlug,
        page,
        limit,
      }),
    ]);

    if (!modelHeader) {
      return null;
    }

    return {
      ...modelHeader,
      totalVideos: videosResponse.totalVideos,
      videos: videosResponse,
    };
  } catch (error) {
    console.error(
      `Failed to fetch model profile details for slug "${normalizedSlug}":`,
      error,
    );
    return null;
  }
};
