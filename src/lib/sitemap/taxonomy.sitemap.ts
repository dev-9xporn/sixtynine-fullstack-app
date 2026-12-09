import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { Category } from "@/models/category.model";
import { Playlist } from "@/models/playlist.model";
import { Media } from "@/models/media.model";

export interface SitemapTaxonomyItem {
  slug: string;
  updatedAt?: Date;
}

/**
 * Fetches all active, indexable category slugs that contain at least one
 * published video to prevent thin-content archive pages in the sitemap.
 */
export async function getAllCategoriesForSitemap(): Promise<
  SitemapTaxonomyItem[]
> {
  await connectDB();

  const categoryStats = await Media.aggregate([
    {
      $match: {
        status: "published",
        isDeleted: false,
        isApproved: { $ne: false },
      },
    },
    { $project: { "category.id": 1, _id: 0 } },
    { $unwind: "$category" },
    {
      $group: {
        _id: "$category.id",
        count: { $sum: 1 },
      },
    },
    { $match: { count: { $gte: 1 } } },
  ]).option({ maxTimeMS: 5000 });

  const validCategoryIds = categoryStats
    .map((item) => item._id)
    .filter((id): id is Types.ObjectId => Boolean(id));

  if (!validCategoryIds.length) return [];

  const categories = await Category.find({
    _id: { $in: validCategoryIds },
    isActive: { $ne: false },
    isDeleted: { $ne: true },
    "seo.isNoIndex": { $ne: true },
    slug: { $exists: true, $nin: ["", null] },
  })
    .maxTimeMS(3000)
    .sort({ priority: -1, name: 1 })
    .select("slug updatedAt -_id")
    .lean();

  return categories.map((c) => ({
    slug: c.slug,
    updatedAt: c.updatedAt,
  }));
}

/**
 * Fetches all active, public, indexable studio slugs that contain at least one
 * published video to prevent thin-content channel pages in the sitemap.
 */
export async function getAllStudiosForSitemap(): Promise<
  SitemapTaxonomyItem[]
> {
  await connectDB();

  const studioStats = await Media.aggregate([
    {
      $match: {
        status: "published",
        isDeleted: false,
        isApproved: { $ne: false },
      },
    },
    { $project: { playlists: 1, _id: 0 } },
    { $unwind: "$playlists" },
    {
      $group: {
        _id: "$playlists",
        count: { $sum: 1 },
      },
    },
    { $match: { count: { $gte: 1 } } },
  ]).option({ maxTimeMS: 5000 });

  const validStudioIds = studioStats
    .map((item) => item._id)
    .filter((id): id is Types.ObjectId => Boolean(id));

  if (!validStudioIds.length) return [];

  const studios = await Playlist.find({
    _id: { $in: validStudioIds },
    isActive: { $ne: false },
    isDeleted: false,
    status: "active",
    isPublic: { $ne: false },
    "seo.isNoIndex": { $ne: true },
    slug: { $exists: true, $nin: ["", null] },
  })
    .maxTimeMS(3000)
    .sort({ priority: -1, name: 1 })
    .select("slug updatedAt -_id")
    .lean();

  return studios.map((s) => ({
    slug: s.slug,
    updatedAt: s.updatedAt,
  }));
}
