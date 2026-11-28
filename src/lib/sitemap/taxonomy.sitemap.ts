import { connectDB } from "@/lib/db";
import { Category } from "@/models/category.model";
import { Playlist } from "@/models/playlist.model";

export interface SitemapTaxonomyItem {
  slug: string;
  updatedAt?: Date;
}

/**
 * Fetches all active, indexable category slugs for XML sitemap generation.
 */
export async function getAllCategoriesForSitemap(): Promise<
  SitemapTaxonomyItem[]
> {
  await connectDB();

  const categories = await Category.find({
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
 * Fetches all active, public, indexable studio slugs for XML sitemap generation.
 */
export async function getAllStudiosForSitemap(): Promise<
  SitemapTaxonomyItem[]
> {
  await connectDB();

  const studios = await Playlist.find({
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