import type { QueryFilter } from "mongoose";
import { connectDB } from "@/lib/db";
import { Person } from "@/models/person.model";
import type { IPerson } from "@/schemas/person.schema";
import { getStorageFileUrl } from "@/utils/url";

const ACTIVE_MODELS_FILTER: QueryFilter<IPerson> = {
  isDeleted: { $ne: true },
  status: "active",
  isActive: { $ne: false },
  "seo.isNoIndex": { $ne: true },
  slug: { $exists: true, $nin: ["", null] },
};

interface LeanSitemapModel {
  slug: string;
  updatedAt?: Date;
  media?: {
    avatar?: {
      url?: string | null;
      key?: string | null;
    } | null;
  };
}

/**
 * Returns total count of indexable active models for sitemap pagination.
 */
export async function getTotalPublishedModelsCount(): Promise<number> {
  await connectDB();
  return Person.countDocuments(ACTIVE_MODELS_FILTER).maxTimeMS(3000);
}

/**
 * Fetches paginated indexable model entries for XML sitemap generation.
 */
export async function getPaginatedModelsForSitemap({
  skip,
  limit,
}: {
  skip: number;
  limit: number;
}) {
  await connectDB();

  const safeSkip = Math.max(0, Math.floor(skip));
  const safeLimit = Math.min(Math.max(1, Math.floor(limit)), 5000);

  const models = await Person.find(ACTIVE_MODELS_FILTER)
    .maxTimeMS(3000)
    .sort({ createdAt: 1 })
    .skip(safeSkip)
    .limit(safeLimit)
    .select("slug updatedAt media.avatar -_id")
    .lean<LeanSitemapModel[]>();

  return models.map((model) => {
    const rawAvatar =
      model.media?.avatar?.key || model.media?.avatar?.url || null;

    return {
      slug: model.slug,
      updatedAt: model.updatedAt,
      avatarUrl: getStorageFileUrl(rawAvatar) || null,
    };
  });
}