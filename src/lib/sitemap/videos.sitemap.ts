import type { QueryFilter } from "mongoose";
import { connectDB } from "@/lib/db";
import { Media } from "@/models/media.model";
import "@/models/person.model";
import "@/models/playlist.model";
import type { IMedia } from "@/schemas/media.schema";
import { getStorageFileUrl } from "@/utils/url";
import { cleanFilenameToTitle } from "@/utils/formatFilename";
import { buildSeoVideoTitle } from "@/utils/seoTitle";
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
  badgeText?: string | null;
  activeResolutions?: string[] | null;
  duration?: number;
  createdAt?: Date;
  updatedAt?: Date;
  persons?: Array<{ name?: string | null }> | null;
  playlists?: Array<{ name?: string | null }> | null;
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
 * Keeps title within Google Video Sitemap's 100-character limit
 */
function truncateForVideoSitemap(text: string, maxLength = 100): string {
  if (text.length <= maxLength) return text;
  const trimmed = text.slice(0, maxLength - 3);
  const lastSpace = trimmed.lastIndexOf(" ");
  return (
    (lastSpace > 60 ? trimmed.slice(0, lastSpace) : trimmed).trim() + "..."
  );
}

/**
 * Returns total count of published, indexable videos for sitemap pagination.
 */
export async function getTotalPublishedVideosCount(): Promise<number> {
  await connectDB();
  return Media.countDocuments(PUBLISHED_VIDEOS_FILTER).maxTimeMS(10000);
}

/**
 * Cleans truncated descriptions ending with "..." so Google Sitemap gets clean sentences.
 */
function cleanSitemapDescription(rawDesc: string, fallback: string): string {
  const cleaned = rawDesc.replace(/\s+/g, " ").trim();
  if (!cleaned) return fallback;

  // If the stored description was pre-truncated with "..." mid-word/mid-sentence
  if (cleaned.endsWith("...") || cleaned.endsWith("…")) {
    const withoutDots = cleaned.replace(/[.…]+$/, "").trim();
    const lastSpace = withoutDots.lastIndexOf(" ");
    // Drop the cut-off partial word at the end and close cleanly
    const cleanCut =
      lastSpace > 40 ? withoutDots.slice(0, lastSpace).trim() : withoutDots;
    return cleanCut ? `${cleanCut}.` : fallback;
  }

  return cleaned;
}

/**
 * Fetches paginated published videos with guaranteed non-empty descriptions
 * and SEO-enriched titles for standard and Video XML sitemaps.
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
    .maxTimeMS(15000)
    .sort({ createdAt: 1 })
    .skip(safeSkip)
    .limit(safeLimit)
    .select(
      "title slug description badgeText activeResolutions duration persons playlists createdAt updatedAt seo.metaDescription thumbnails.selected -_id",
    )
    .populate("persons", "name -_id")
    .populate("playlists", "name -_id")
    .lean<LeanSitemapVideo[]>();

  return videos.map((video) => {
    const cleanTitle = cleanFilenameToTitle(video.title || "Untitled Video");

    const modelEntities = Array.isArray(video.persons)
      ? video.persons
          .filter((p): p is { name: string } => Boolean(p?.name?.trim()))
          .map((p) => ({ name: p.name.trim() }))
      : [];

    const studioEntities = Array.isArray(video.playlists)
      ? video.playlists
          .filter((s): s is { name: string } => Boolean(s?.name?.trim()))
          .map((s) => ({ name: s.name.trim() }))
      : [];

    const seoTitle = buildSeoVideoTitle({
      title: cleanTitle,
      models: modelEntities,
      studios: studioEntities,
      resolutions: video.activeResolutions,
      maxQuality: video.badgeText,
    });

    const sitemapSafeTitle = truncateForVideoSitemap(seoTitle, 100);

    const qualityLabel = video.badgeText?.trim() || "HD";
    const fallbackDescription = `Watch ${seoTitle} in full ${qualityLabel} quality on ${SITE_CONFIG.name}.`;
    const rawDescription =
      video.seo?.metaDescription?.trim() || video.description?.trim() || "";

    const resolvedDescription = cleanSitemapDescription(
      rawDescription,
      fallbackDescription,
    );

    const rawThumb =
      video.thumbnails?.selected?.key ||
      video.thumbnails?.selected?.url ||
      null;

    // Do not wrap with escapeXml; Next.js MetadataRoute.Sitemap handles XML escaping automatically
    return {
      title: escapeXml(sitemapSafeTitle),
      slug: video.slug || "",
      description: escapeXml(resolvedDescription),
      duration: typeof video.duration === "number" ? video.duration : 0,
      createdAt: video.createdAt,
      updatedAt: video.updatedAt,
      thumbnailUrl: getStorageFileUrl(rawThumb) || null,
    };
  });
}
