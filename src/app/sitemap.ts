import type { MetadataRoute } from "next";
import {
  getTotalPublishedVideosCount,
  getPaginatedVideosForSitemap,
  getTotalPublishedModelsCount,
  getPaginatedModelsForSitemap,
  getAllCategoriesForSitemap,
  getAllStudiosForSitemap,
} from "@/lib/sitemap";
import { SITE_CONFIG } from "@/constants/siteConfig";

/** Force dynamic rendering so static.xml is not locked to empty build-time routes, while caching for 1 hour. */
export const dynamic = "force-dynamic";
export const revalidate = 3600;

const BASE_URL = SITE_CONFIG.url.replace(/\/+$/, "");
const URLS_PER_SITEMAP = 5000;

/** Canonical preset video feed slugs under `/videos/[slug]` (excludes `/videos/latest` which redirects to `/`). */
const PRESET_VIDEO_FEEDS = [
  "trending",
  "most-liked",
  "longest",
  "shortest",
  "oldest",
] as const;

/**
 * Resolves a relative asset path or external URL into an absolute HTTPS URL.
 */
function toAbsoluteUrl(url: string | null | undefined): string {
  const cleaned = url?.trim();
  if (!cleaned) {
    return `${BASE_URL}${SITE_CONFIG.defaultOgImage}`;
  }
  if (cleaned.startsWith("http://") || cleaned.startsWith("https://")) {
    return cleaned;
  }
  return `${BASE_URL}${cleaned.startsWith("/") ? "" : "/"}${cleaned}`;
}

/**
 * Builds core static and canonical top-level directory routes for the static sitemap chunk.
 */
function getBaseStaticRoutes(now: Date): MetadataRoute.Sitemap {
  return [
    {
      url: BASE_URL,
      lastModified: now,
      changeFrequency: "hourly",
      priority: 1.0,
    },
    {
      url: `${BASE_URL}/most-viewed`,
      lastModified: now,
      changeFrequency: "hourly",
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/categories`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/models`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/studios`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    ...PRESET_VIDEO_FEEDS.map((feed) => ({
      url: `${BASE_URL}/videos/${feed}`,
      lastModified: now,
      changeFrequency: "hourly" as const,
      priority: 0.8,
    })),
  ];
}

/**
 * Generates partitioned sitemap IDs (`static`, `models-N`, `videos-N`)
 * to keep each XML file under 5,000 URLs for fast search engine crawling.
 */
export async function generateSitemaps() {
  try {
    const [totalVideos, totalModels] = await Promise.all([
      getTotalPublishedVideosCount(),
      getTotalPublishedModelsCount(),
    ]);

    const videoChunks = Math.ceil(totalVideos / URLS_PER_SITEMAP);
    const modelChunks = Math.ceil(totalModels / URLS_PER_SITEMAP);

    const sitemaps: { id: string }[] = [{ id: "static" }];

    for (let i = 0; i < modelChunks; i++) {
      sitemaps.push({ id: `models-${i}` });
    }

    for (let i = 0; i < videoChunks; i++) {
      sitemaps.push({ id: `videos-${i}` });
    }

    return sitemaps;
  } catch (error) {
    console.warn(
      "[Sitemap] DB unavailable during build, falling back to static segment:",
      error,
    );
    return [{ id: "static" }];
  }
}

/**
 * Generates XML sitemap entries for the requested sitemap partition ID.
 */
export default async function sitemap(props: {
  id: Promise<string> | string;
}): Promise<MetadataRoute.Sitemap> {
  const resolvedId = String(await props.id);
  const now = new Date();

  // 1. Static routes + active categories and studios
  if (resolvedId === "static") {
    const baseRoutes = getBaseStaticRoutes(now);
    try {
      const [categories, studios] = await Promise.all([
        getAllCategoriesForSitemap(),
        getAllStudiosForSitemap(),
      ]);

      return [
        ...baseRoutes,
        ...categories.map((cat) => ({
          url: `${BASE_URL}/videos/category/${cat.slug}`,
          lastModified: cat.updatedAt ? new Date(cat.updatedAt) : now,
          changeFrequency: "daily" as const,
          priority: 0.7,
        })),
        ...studios.map((studio) => ({
          url: `${BASE_URL}/studios/${studio.slug}`,
          lastModified: studio.updatedAt ? new Date(studio.updatedAt) : now,
          changeFrequency: "daily" as const,
          priority: 0.7,
        })),
      ];
    } catch (error) {
      console.warn(
        "[Sitemap] Failed to load dynamic categories/studios:",
        error,
      );
      return baseRoutes;
    }
  }

  // 2. Paginated model profile entries with image extensions
  if (resolvedId.startsWith("models-")) {
    const pageIndex = Number(resolvedId.replace("models-", ""));
    if (!Number.isInteger(pageIndex) || pageIndex < 0) return [];

    try {
      const skip = pageIndex * URLS_PER_SITEMAP;
      const models = await getPaginatedModelsForSitemap({
        skip,
        limit: URLS_PER_SITEMAP,
      });

      return models.map((model) => ({
        url: `${BASE_URL}/models/${model.slug}`,
        lastModified: model.updatedAt ? new Date(model.updatedAt) : now,
        changeFrequency: "weekly",
        priority: 0.8,
        ...(model.avatarUrl && { images: [toAbsoluteUrl(model.avatarUrl)] }),
      }));
    } catch (error) {
      console.error(`[Sitemap] Failed to generate ${resolvedId}:`, error);
      return [];
    }
  }

  // 3. Paginated video watch entries with Google Video Sitemap metadata
  if (resolvedId.startsWith("videos-")) {
    const pageIndex = Number(resolvedId.replace("videos-", ""));
    if (!Number.isInteger(pageIndex) || pageIndex < 0) return [];

    try {
      const skip = pageIndex * URLS_PER_SITEMAP;
      const videos = await getPaginatedVideosForSitemap({
        skip,
        limit: URLS_PER_SITEMAP,
      });

      return videos.map((video) => {
        const watchUrl = `${BASE_URL}/watch/${video.slug}`;
        const thumbnail = toAbsoluteUrl(video.thumbnailUrl);
        const safeDescription = video.description.slice(0, 2048);

        return {
          url: watchUrl,
          lastModified: video.updatedAt ? new Date(video.updatedAt) : now,
          changeFrequency: "monthly",
          priority: 0.7,
          images: [thumbnail],
          videos: [
            {
              title: video.title,
              thumbnail_loc: thumbnail,
              player_loc: watchUrl,
              description: safeDescription,
              ...(typeof video.duration === "number" &&
                video.duration > 0 && {
                  duration: Math.floor(video.duration),
                }),
              ...(video.createdAt && {
                publication_date: new Date(video.createdAt).toISOString(),
              }),
              family_friendly: "no",
            },
          ],
        };
      });
    } catch (error) {
      console.error(`[Sitemap] Failed to generate ${resolvedId}:`, error);
      return [];
    }
  }

  return [];
}
