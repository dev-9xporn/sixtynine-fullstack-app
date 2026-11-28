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

// Revalidate generated sitemap segments every hour
export const revalidate = 3600;

const BASE_URL = SITE_CONFIG.url.replace(/\/+$/, "");
const URLS_PER_SITEMAP = 10000;

const PRESET_VIDEO_FEEDS = [
  "trending",
  "most-viewed",
  "most-liked",
  "latest",
  "longest",
  "shortest",
  "oldest",
] as const;

/**
 * Ensures image and thumbnail URLs are absolute (`https://...`)
 * as required by Google Image and Video Sitemap specifications.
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
 * 1. Calculates total sitemap segment IDs (`static`, `models-N`, `videos-N`)
 * to keep each XML sitemap well below Google's 50,000-URL limit.
 */
export async function generateSitemaps() {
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
}

/**
 * 2. Generates the XML sitemap payload for a given segment ID.
 */
export default async function sitemap(props: {
  id: Promise<string> | string;
}): Promise<MetadataRoute.Sitemap> {
  // Next.js 16 passes `id` as a Promise; await and normalize to string
  const resolvedId = String(await props.id);

  // A. Static routes, preset video feeds, categories, and studios
  if (resolvedId === "static") {
    const [categories, studios] = await Promise.all([
      getAllCategoriesForSitemap(),
      getAllStudiosForSitemap(),
    ]);

    const now = new Date();

    return [
      {
        url: BASE_URL,
        lastModified: now,
        changeFrequency: "hourly",
        priority: 1.0,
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
  }

  // B. Paginated model profile sitemaps (`models-0`, `models-1`, ...)
  if (resolvedId.startsWith("models-")) {
    const pageIndex = Number(resolvedId.replace("models-", ""));
    if (!Number.isInteger(pageIndex) || pageIndex < 0) return [];

    const skip = pageIndex * URLS_PER_SITEMAP;
    const models = await getPaginatedModelsForSitemap({
      skip,
      limit: URLS_PER_SITEMAP,
    });

    return models.map((model) => ({
      url: `${BASE_URL}/models/${model.slug}`,
      lastModified: model.updatedAt ? new Date(model.updatedAt) : new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
      ...(model.avatarUrl && { images: [toAbsoluteUrl(model.avatarUrl)] }),
    }));
  }

  // C. Paginated video watch sitemaps with Google Video Sitemap extensions (`videos-0`, `videos-1`, ...)
  if (resolvedId.startsWith("videos-")) {
    const pageIndex = Number(resolvedId.replace("videos-", ""));
    if (!Number.isInteger(pageIndex) || pageIndex < 0) return [];

    const skip = pageIndex * URLS_PER_SITEMAP;
    const videos = await getPaginatedVideosForSitemap({
      skip,
      limit: URLS_PER_SITEMAP,
    });

    return videos.map((video) => {
      const thumbnail = toAbsoluteUrl(video.thumbnailUrl);
      const safeTitle = video.title.slice(0, 100);
      const safeDescription = (
        video.description?.trim() ||
        `Watch ${video.title} on ${SITE_CONFIG.name}.`
      ).slice(0, 2048);

      return {
        url: `${BASE_URL}/watch/${video.slug}`,
        lastModified: video.updatedAt ? new Date(video.updatedAt) : new Date(),
        changeFrequency: "monthly",
        priority: 0.7,
        images: [thumbnail],
        videos: [
          {
            title: safeTitle,
            thumbnail_loc: thumbnail,
            description: safeDescription,
            ...(typeof video.duration === "number" &&
              video.duration > 0 && {
                duration: Math.floor(video.duration),
              }),
            ...(video.createdAt && {
              publication_date: new Date(video.createdAt).toISOString(),
            }),
            // Matches `isFamilyFriendly: false` in VideoSchema
            family_friendly: "no",
          },
        ],
      };
    });
  }

  return [];
}
