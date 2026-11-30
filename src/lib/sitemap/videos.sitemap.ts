import type { QueryFilter } from "mongoose";
import { connectDB } from "@/lib/db";
import { Media } from "@/models/media.model";
import type { IMedia } from "@/schemas/media.schema";
import { getStorageFileUrl } from "@/utils/url";
import { cleanFilenameToTitle } from "@/utils/formatFilename";
import { SITE_CONFIG } from "@/constants/siteConfig";

const PUBLISHED_VIDEOS_FILTER: QueryFilter<IMedia> = {
  status: "published",
  isDeleted: false,
  isApproved: { $ne: false },
  "seo.isNoIndex": { $ne: true },
  slug: { $exists: true, $nin: ["", null] },
};

interface LeanSitemapVideo {
  title?: string;
  slug?: string;
  description?: string;
  badgeText?: string;
  duration?: number;
  createdAt?: Date;
  updatedAt?: Date;
  seo?: {
    metaDescription?: string | null;
  };
  thumbnails?: {
    selected?: {
      url?: string | null;
      key?: string | null;
    } | null;
  };
}

function escapeXml(unsafe: string): string {
  return unsafe
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * Returns total count of published, indexable videos for sitemap pagination.
 */
export async function getTotalPublishedVideosCount(): Promise<number> {
  await connectDB();
  return Media.countDocuments(PUBLISHED_VIDEOS_FILTER).maxTimeMS(3000);
}

/**
 * Fetches paginated published videos with guaranteed non-empty descriptions
 * for standard and Video XML sitemaps.
 */
export async function getPaginatedVideosForSitemap({
  skip,
  limit,
}: {
  skip: number;
  limit: number;
}) {
  await connectDB();

  const safeSkip = Math.max(0, Math.floor(skip));
  const safeLimit = Math.min(Math.max(1, Math.floor(limit)), 5000);

  const videos = await Media.find(PUBLISHED_VIDEOS_FILTER)
    .maxTimeMS(3000)
    .sort({ createdAt: 1 })
    .skip(safeSkip)
    .limit(safeLimit)
    .select(
      "title slug description badgeText duration createdAt updatedAt seo.metaDescription thumbnails.selected -_id",
    )
    .lean<LeanSitemapVideo[]>();

  return videos.map((video) => {
    const cleanTitle = cleanFilenameToTitle(video.title || "Untitled Video");
    const qualityLabel = video.badgeText?.trim() || "HD";
    const resolvedDescription =
      video.seo?.metaDescription?.trim() ||
      video.description?.trim() ||
      `Watch ${cleanTitle} in full ${qualityLabel} quality on ${SITE_CONFIG.name}.`;

    const rawThumb =
      video.thumbnails?.selected?.key ||
      video.thumbnails?.selected?.url ||
      null;

    return {
      title: escapeXml(cleanTitle),
      slug: video.slug || "",
      description: escapeXml(resolvedDescription),
      duration: typeof video.duration === "number" ? video.duration : 0,
      createdAt: video.createdAt,
      updatedAt: video.updatedAt,
      thumbnailUrl: getStorageFileUrl(rawThumb) || null,
    };
  });
}
