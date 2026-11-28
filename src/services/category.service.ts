import { unstable_cache } from "next/cache";
import { connectDB } from "@/lib/db";
import { Category } from "@/models/category.model";
import { Media } from "@/models/media.model";
import type {
  CategoriesPaginated,
  ICategoryBase,
  IFeaturedCategory,
} from "@/types/category.types";
import { toTitleCase } from "@/utils/formatString";
import { getStorageFileUrl } from "@/utils/url";
import { Types } from "mongoose";
import { CACHE_TAGS } from "@/constants/cacheTags";

// =========================================================================
// 1. TYPES & SECURITY HELPERS
// =========================================================================

export interface GetCategoriesOptions {
  limit?: number;
  page?: number;
  letter?: string;
}

export interface GetFeaturedCategoriesOptions {
  limit?: number;
  type?: "featured" | "trending" | "both" | "all";
  sortBy?: "videoCount" | "priority";
}

const MAX_PAGE_NUMBER = 500;
const ALLOWED_TYPES = new Set(["featured", "trending", "both", "all"]);
const ALLOWED_SORT_BY = new Set(["videoCount", "priority"]);

function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// =========================================================================
// 2. DIRECT DB QUERY: GET CATEGORIES (Throws on DB Error so errors aren't cached)
// =========================================================================

const fetchCategoriesFromDB = async (
  options: Required<GetCategoriesOptions>,
): Promise<CategoriesPaginated> => {
  await connectDB();

  const { limit, page, letter } = options;
  const skip = (page - 1) * limit;

  const query: Record<string, unknown> = {};

  if (letter && letter !== "ALL") {
    if (letter === "#") {
      query.name = { $regex: /^[^a-zA-Z]/ };
    } else {
      query.name = { $regex: `^${escapeRegex(letter)}`, $options: "i" };
    }
  }

  // 1. Total count & paginated categories in parallel
  const [totalItems, categories] = await Promise.all([
    Category.countDocuments(query).maxTimeMS(2000),
    Category.find(query)
      .maxTimeMS(2000)
      .sort({ priority: -1, name: 1 })
      .skip(skip)
      .limit(limit)
      .select("_id name slug")
      .lean(),
  ]);

  if (!categories.length) {
    return {
      categories: [],
      totalItems,
      totalPages: Math.ceil(totalItems / limit) || 0,
      currentPage: page,
      itemsPerPage: limit,
    };
  }

  const categoryIds = categories.map(
    (cat) => new Types.ObjectId(cat._id.toString()),
  );

  // 2. Aggregate actual published media count
  const mediaCounts = await Media.aggregate([
    {
      $match: {
        "category.id": { $in: categoryIds },
        status: "published",
        isDeleted: false,
      },
    },
    { $unwind: "$category" },
    {
      $match: {
        "category.id": { $in: categoryIds },
      },
    },
    {
      $group: {
        _id: "$category.id",
        count: { $sum: 1 },
      },
    },
  ]).option({ maxTimeMS: 2500 });

  const countMap = new Map<string, number>();
  mediaCounts.forEach((item) => {
    if (item._id) {
      countMap.set(item._id.toString(), item.count);
    }
  });

  const formattedCategories: ICategoryBase[] = categories.map((cat) => ({
    id: cat._id.toString(),
    name: toTitleCase(cat.name),
    slug: cat.slug || "",
    videoCount: countMap.get(cat._id.toString()) || 0,
  }));

  return {
    categories: formattedCategories,
    totalItems,
    totalPages: Math.ceil(totalItems / limit) || 1,
    currentPage: page,
    itemsPerPage: limit,
  };
};

// Cached wrapper
const getCachedCategories = unstable_cache(
  fetchCategoriesFromDB,
  ["categories-list"],
  {
    revalidate: 300,
    tags: [CACHE_TAGS.CATEGORIES, CACHE_TAGS.VIDEOS],
  },
);

export const getCategories = async (
  options: GetCategoriesOptions = {},
): Promise<CategoriesPaginated> => {
  const rawLetter =
    typeof options.letter === "string"
      ? options.letter.trim().toUpperCase()
      : "ALL";
  const normalizedLetter =
    rawLetter === "ALL" || rawLetter === "#" || /^[A-Z0-9]$/.test(rawLetter)
      ? rawLetter
      : "ALL";

  const normalizedOptions: Required<GetCategoriesOptions> = {
    limit: Math.min(Math.max(1, Math.floor(options.limit || 12)), 100),
    page: Math.max(1, Math.floor(options.page || 1)),
    letter: normalizedLetter,
  };

  if (normalizedOptions.page > MAX_PAGE_NUMBER) {
    return {
      categories: [],
      totalItems: 0,
      totalPages: 0,
      currentPage: normalizedOptions.page,
      itemsPerPage: normalizedOptions.limit,
    };
  }

  try {
    return await getCachedCategories(normalizedOptions);
  } catch (error) {
    console.error("Failed to fetch categories:", error);
    return {
      categories: [],
      totalItems: 0,
      totalPages: 0,
      currentPage: normalizedOptions.page,
      itemsPerPage: normalizedOptions.limit,
    };
  }
};

// =========================================================================
// 3. DIRECT DB QUERY: FEATURED / TRENDING / MOST VIDEOS CATEGORIES
// =========================================================================

const fetchFeaturedOrTrendingCategoriesFromDB = async (
  options: Required<GetFeaturedCategoriesOptions>,
): Promise<IFeaturedCategory[]> => {
  await connectDB();

  const { limit, type, sortBy } = options;

  let filterQuery: Record<string, unknown> = {};
  if (type === "featured") {
    filterQuery = { isFeatured: true };
  } else if (type === "trending") {
    filterQuery = { isTrending: true };
  } else if (type === "both") {
    filterQuery = { $or: [{ isFeatured: true }, { isTrending: true }] };
  }

  const rawCategories = await Category.find(filterQuery)
    .maxTimeMS(2000)
    .select("_id name slug image videoCount priority isFeatured isTrending")
    .lean();

  if (!rawCategories.length) return [];

  const allCategoryIds = rawCategories.map(
    (cat) => new Types.ObjectId(cat._id.toString()),
  );

  const mediaStats = await Media.aggregate([
    {
      $match: {
        "category.id": { $in: allCategoryIds },
        status: "published",
        isDeleted: false,
      },
    },
    { $unwind: "$category" },
    {
      $match: {
        "category.id": { $in: allCategoryIds },
      },
    },
    { $sort: { createdAt: -1 } },
    {
      $group: {
        _id: "$category.id",
        actualVideoCount: { $sum: 1 },
        candidateThumbnails: {
          $push: {
            $ifNull: ["$thumbnails.grid.key", "$thumbnails.selected.key"],
          },
        },
      },
    },
    {
      $project: {
        _id: 1,
        actualVideoCount: 1,
        candidateThumbnails: { $slice: ["$candidateThumbnails", 15] },
      },
    },
  ]).option({ maxTimeMS: 2500 });

  const statsMap = new Map<string, { count: number; thumbnails: string[] }>();

  mediaStats.forEach((item) => {
    if (item._id) {
      statsMap.set(item._id.toString(), {
        count: item.actualVideoCount || 0,
        thumbnails: (item.candidateThumbnails || []).filter(Boolean),
      });
    }
  });

  const sortedCategories = rawCategories
    .map((cat) => {
      const catIdStr = cat._id.toString();
      const liveStats = statsMap.get(catIdStr);
      const finalVideoCount =
        liveStats !== undefined ? liveStats.count : Number(cat.videoCount) || 0;

      return {
        ...cat,
        catIdStr,
        finalVideoCount,
        priorityNum: Number(cat.priority) || 0,
      };
    })
    .sort((a, b) => {
      if (sortBy === "videoCount") {
        if (b.finalVideoCount !== a.finalVideoCount) {
          return b.finalVideoCount - a.finalVideoCount;
        }
        return b.priorityNum - a.priorityNum;
      } else {
        if (b.priorityNum !== a.priorityNum) {
          return b.priorityNum - a.priorityNum;
        }
        return b.finalVideoCount - a.finalVideoCount;
      }
    })
    .slice(0, limit);

  const usedImageKeys = new Set<string>();
  sortedCategories.forEach((cat) => {
    if (cat.image?.key) {
      usedImageKeys.add(cat.image.key);
    }
  });

  return sortedCategories.map((cat) => {
    let chosenImageKey: string | null = cat.image?.key || null;

    if (!chosenImageKey) {
      const candidates = statsMap.get(cat.catIdStr)?.thumbnails || [];
      const uniqueThumb = candidates.find((key) => !usedImageKeys.has(key));

      if (uniqueThumb) {
        chosenImageKey = uniqueThumb;
        usedImageKeys.add(uniqueThumb);
      } else if (candidates.length > 0) {
        chosenImageKey = candidates[0];
      }
    }

    return {
      id: cat.catIdStr,
      name: toTitleCase(cat.name),
      slug: cat.slug || "",
      imageUrl: getStorageFileUrl(chosenImageKey) || "",
      videoCount: cat.finalVideoCount,
      priority: cat.priorityNum,
      isFeatured: Boolean(cat.isFeatured),
      isTrending: Boolean(cat.isTrending),
    };
  });
};

// Cached wrapper
const getCachedFeaturedOrTrendingCategories = unstable_cache(
  fetchFeaturedOrTrendingCategoriesFromDB,
  ["featured-trending-categories"],
  {
    revalidate: 300,
    tags: [CACHE_TAGS.CATEGORIES, CACHE_TAGS.VIDEOS],
  },
);

export const getFeaturedOrTrendingCategories = async (
  options: GetFeaturedCategoriesOptions = {},
): Promise<IFeaturedCategory[]> => {
  const normalizedType =
    options.type && ALLOWED_TYPES.has(options.type) ? options.type : "all";
  const normalizedSortBy =
    options.sortBy && ALLOWED_SORT_BY.has(options.sortBy)
      ? options.sortBy
      : "videoCount";

  const normalizedOptions: Required<GetFeaturedCategoriesOptions> = {
    limit: Math.min(Math.max(1, Math.floor(options.limit || 12)), 100),
    type: normalizedType,
    sortBy: normalizedSortBy,
  };

  try {
    return await getCachedFeaturedOrTrendingCategories(normalizedOptions);
  } catch (error) {
    console.error("Failed to fetch featured/trending categories:", error);
    return [];
  }
};
