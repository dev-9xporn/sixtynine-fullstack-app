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
// 1. DIRECT DB QUERY: GET CATEGORIES (Optimized Projection & Deterministic Cache)
// =========================================================================

const fetchCategoriesFromDB = async (
  limit: number,
  page: number,
  letter: string,
): Promise<CategoriesPaginated> => {
  await connectDB();
  const skip = (page - 1) * limit;

  const query: Record<string, unknown> = {};

  if (letter && letter !== "ALL") {
    query.name =
      letter === "#"
        ? { $regex: /^[^a-zA-Z]/ }
        : { $regex: `^${escapeRegex(letter)}`, $options: "i" };
  }

  const [totalItems, categories] = await Promise.all([
    Category.countDocuments(query).maxTimeMS(4000),
    Category.find(query)
      .maxTimeMS(4000)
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

  // Project only category field before $unwind to drastically lower RAM & CPU load
  const mediaCounts = await Media.aggregate([
    {
      $match: {
        "category.id": { $in: categoryIds },
        status: "published",
        isDeleted: false,
      },
    },
    { $project: { "category.id": 1, _id: 0 } },
    { $unwind: "$category" },
    { $match: { "category.id": { $in: categoryIds } } },
    { $group: { _id: "$category.id", count: { $sum: 1 } } },
  ]).option({ maxTimeMS: 5000 });

  const countMap = new Map<string, number>();
  for (const item of mediaCounts) {
    if (item._id) {
      countMap.set(item._id.toString(), item.count);
    }
  }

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

// ✅ Primitive arguments guarantee deterministic cache keys
const getCachedCategories = unstable_cache(
  fetchCategoriesFromDB,
  ["categories-list-v2"],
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

  const limit = Math.min(Math.max(1, Math.floor(options.limit || 12)), 100);
  const page = Math.max(1, Math.floor(options.page || 1));

  if (page > MAX_PAGE_NUMBER) {
    return {
      categories: [],
      totalItems: 0,
      totalPages: 0,
      currentPage: page,
      itemsPerPage: limit,
    };
  }

  try {
    return await getCachedCategories(limit, page, normalizedLetter);
  } catch (error) {
    console.error("Failed to fetch categories:", error);
    return {
      categories: [],
      totalItems: 0,
      totalPages: 0,
      currentPage: page,
      itemsPerPage: limit,
    };
  }
};

// =========================================================================
// 2. DIRECT DB QUERY: FEATURED / TRENDING CATEGORIES
// =========================================================================

const fetchFeaturedOrTrendingCategoriesFromDB = async (
  limit: number,
  type: string,
  sortBy: string,
): Promise<IFeaturedCategory[]> => {
  await connectDB();

  let filterQuery: Record<string, unknown> = {};
  if (type === "featured") {
    filterQuery = { isFeatured: true };
  } else if (type === "trending") {
    filterQuery = { isTrending: true };
  } else if (type === "both") {
    filterQuery = { $or: [{ isFeatured: true }, { isTrending: true }] };
  }

  const rawCategories = await Category.find(filterQuery)
    .maxTimeMS(4000)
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
    {
      $project: {
        "category.id": 1,
        createdAt: 1,
        "thumbnails.grid.key": 1,
        "thumbnails.selected.key": 1,
        _id: 0,
      },
    },
    { $unwind: "$category" },
    { $match: { "category.id": { $in: allCategoryIds } } },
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
  ]).option({ maxTimeMS: 5000 });

  const statsMap = new Map<string, { count: number; thumbnails: string[] }>();

  for (const item of mediaStats) {
    if (item._id) {
      statsMap.set(item._id.toString(), {
        count: item.actualVideoCount || 0,
        thumbnails: (item.candidateThumbnails || []).filter(Boolean),
      });
    }
  }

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
  for (const cat of sortedCategories) {
    if (cat.image?.key) {
      usedImageKeys.add(cat.image.key);
    }
  }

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

const getCachedFeaturedOrTrendingCategories = unstable_cache(
  fetchFeaturedOrTrendingCategoriesFromDB,
  ["featured-trending-categories-v2"],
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
  const limit = Math.min(Math.max(1, Math.floor(options.limit || 12)), 100);

  try {
    return await getCachedFeaturedOrTrendingCategories(
      limit,
      normalizedType,
      normalizedSortBy,
    );
  } catch (error) {
    console.error("Failed to fetch featured/trending categories:", error);
    return [];
  }
};
