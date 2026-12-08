import type { QueryFilter } from "mongoose";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { Person } from "@/models/person.model";
import { Media } from "@/models/media.model";
import type { IPerson } from "@/schemas/person.schema";
import { getStorageFileUrl } from "@/utils/url";

/** Base filter ensuring only active, public, indexable model profiles are included. */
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
 * Aggregates ObjectIds of models that have at least one published, approved video
 * to prevent thin-content or empty profile URLs from entering the sitemap.
 */
async function getActiveModelIdsWithVideos(): Promise<Types.ObjectId[]> {
  const stats = await Media.aggregate([
    {
      $match: {
        status: "published",
        isDeleted: false,
        isApproved: { $ne: false },
      },
    },
    { $unwind: "$persons" },
    {
      $group: {
        _id: "$persons",
        count: { $sum: 1 },
      },
    },
    { $match: { count: { $gte: 1 } } },
  ]).option({ maxTimeMS: 5000 });

  return stats
    .map((item) => item._id)
    .filter((id): id is Types.ObjectId => Boolean(id));
}

/**
 * Returns the total count of indexable active models (with >= 1 published video)
 * used to calculate sitemap partition chunks.
 */
export async function getTotalPublishedModelsCount(): Promise<number> {
  await connectDB();
  const validIds = await getActiveModelIdsWithVideos();
  if (!validIds.length) return 0;

  return Person.countDocuments({
    ...ACTIVE_MODELS_FILTER,
    _id: { $in: validIds },
  }).maxTimeMS(3000);
}

/**
 * Fetches paginated indexable model entries (with >= 1 published video)
 * for XML sitemap generation.
 */
export async function getPaginatedModelsForSitemap({
  skip,
  limit,
}: {
  skip: number;
  limit: number;
}) {
  await connectDB();

  const validIds = await getActiveModelIdsWithVideos();
  if (!validIds.length) return [];

  const safeSkip = Math.max(0, Math.floor(skip));
  const safeLimit = Math.min(Math.max(1, Math.floor(limit)), 5000);

  const models = await Person.find({
    ...ACTIVE_MODELS_FILTER,
    _id: { $in: validIds },
  })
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
