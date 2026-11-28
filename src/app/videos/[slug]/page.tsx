import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getGridVideos, VideoSortBy } from "@/services/video.service";
import VideoListingClient from "@/components/video/VideoListingClient";
import { VideoGridSkeleton } from "@/components/skeletons/VideoGridSkeleton";
import { PAGINATION_CONFIG } from "@/constants/paginationConfig";
import { SITE_CONFIG } from "@/constants/siteConfig";
import { constructMetadata } from "@/utils/seo";

interface DynamicVideosPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
}

const itemsPerPage = PAGINATION_CONFIG.GRID_VIDEOS_LIMIT;

interface SortPresetConfig {
  title: string;
  sortBy: VideoSortBy;
  description: string;
  keywords: string[];
}

// Allowed preset sort routes (any unlisted slug returns a 404 Not Found)
const SORT_SLUGS: Record<string, SortPresetConfig> = {
  "most-viewed": {
    title: "Most Viewed Videos",
    sortBy: VideoSortBy.MOST_VIEWED,
    description: `Watch the most viewed videos, top trending hits, and fan-favorite HD & 4K releases on ${SITE_CONFIG.name}.`,
    keywords: [
      "Most viewed videos",
      "Popular HD videos",
      "Top watched 4K scenes",
      `${SITE_CONFIG.name} most viewed`,
    ],
  },
  "most-liked": {
    title: "Most Liked Videos",
    sortBy: VideoSortBy.MOST_LIKED,
    description: `Explore the highest-rated and most liked HD & 4K videos voted by viewers on ${SITE_CONFIG.name}.`,
    keywords: [
      "Most liked videos",
      "Top rated HD videos",
      "Best 4K videos",
      `${SITE_CONFIG.name} top rated`,
    ],
  },
  trending: {
    title: "Trending Videos",
    sortBy: VideoSortBy.TRENDING,
    description: `Stream what is trending right now—discover viral and hot new HD & 4K releases on ${SITE_CONFIG.name}.`,
    keywords: [
      "Trending videos",
      "Viral HD videos",
      "Hot 4K releases",
      `${SITE_CONFIG.name} trending`,
    ],
  },
  latest: {
    title: "Latest Videos",
    sortBy: VideoSortBy.LATEST,
    description: `Watch the latest uploaded HD & 4K video releases updated daily on ${SITE_CONFIG.name}.`,
    keywords: [
      "Latest videos",
      "New HD releases",
      "Newest 4K videos",
      `${SITE_CONFIG.name} latest`,
    ],
  },
  longest: {
    title: "Longest Videos",
    sortBy: VideoSortBy.LONGEST,
    description: `Stream full-length, extended-duration HD & 4K videos on ${SITE_CONFIG.name}.`,
    keywords: [
      "Longest videos",
      "Full length HD videos",
      "Extended 4K scenes",
      `${SITE_CONFIG.name} full videos`,
    ],
  },
  shortest: {
    title: "Shortest Videos",
    sortBy: VideoSortBy.SHORTEST,
    description: `Watch quick, short-duration HD & 4K clips and highlights on ${SITE_CONFIG.name}.`,
    keywords: [
      "Short videos",
      "Quick HD clips",
      "Short 4K scenes",
      `${SITE_CONFIG.name} clips`,
    ],
  },
  oldest: {
    title: "Oldest Videos",
    sortBy: VideoSortBy.OLDEST,
    description: `Browse classic archive releases and the earliest HD videos uploaded on ${SITE_CONFIG.name}.`,
    keywords: [
      "Oldest videos",
      "Classic archive videos",
      "Early HD releases",
      `${SITE_CONFIG.name} archive`,
    ],
  },
};

/**
 * Normalizes a dynamic route slug safely.
 */
function normalizeSlug(rawSlug: string): string {
  return decodeURIComponent(rawSlug || "")
    .trim()
    .toLowerCase();
}

/**
 * Generates pagination-aware SEO metadata for preset video sort feeds.
 * Returns `noindex` metadata for unrecognized slugs before `notFound()` triggers.
 */
export async function generateMetadata({
  params,
  searchParams,
}: DynamicVideosPageProps): Promise<Metadata> {
  const [{ slug }, { page }] = await Promise.all([params, searchParams]);
  const normalizedSlug = normalizeSlug(slug);
  const currentPage = Math.max(1, Math.floor(Number(page) || 1));

  const preset = SORT_SLUGS[normalizedSlug];

  if (!preset) {
    return constructMetadata({
      title: "Page Not Found",
      description: `The requested video feed could not be found on ${SITE_CONFIG.name}.`,
      path: `/videos/${normalizedSlug}`,
      noIndex: true,
    });
  }

  const basePath = `/videos/${normalizedSlug}`;

  return constructMetadata({
    title:
      currentPage > 1
        ? `${preset.title} - Page ${currentPage}`
        : `${preset.title} | HD & 4K Streams`,
    description: preset.description,
    path: currentPage > 1 ? `${basePath}?page=${currentPage}` : basePath,
    keywords: preset.keywords,
  });
}

/**
 * Async Server Component that fetches sorted videos inside a Suspense boundary.
 */
async function FilteredVideosContent({
  preset,
  currentPage,
}: {
  preset: SortPresetConfig;
  currentPage: number;
}) {
  const videoResponse = await getGridVideos({
    limit: itemsPerPage,
    page: currentPage,
    sortBy: preset.sortBy,
  });

  return (
    <VideoListingClient
      initialVideoResponse={videoResponse}
      headerTitle={preset.title}
    />
  );
}

/**
 * Dynamic Videos Listing Page (Server Component)
 * Renders preset sorted video feeds (e.g., /videos/trending, /videos/most-viewed),
 * injects CollectionPage JSON-LD structured data, and streams results via Suspense.
 */
export default async function DynamicVideosPage({
  params,
  searchParams,
}: DynamicVideosPageProps) {
  const [{ slug }, { page }] = await Promise.all([params, searchParams]);
  const normalizedSlug = normalizeSlug(slug);
  const preset = SORT_SLUGS[normalizedSlug];

  // Immediately return 404 if the slug does not match an allowed sort preset
  if (!preset) {
    notFound();
  }

  const currentPage = Math.max(1, Math.floor(Number(page) || 1));
  const basePath = `/videos/${normalizedSlug}`;
  const pageUrl =
    currentPage > 1
      ? `${SITE_CONFIG.url}${basePath}?page=${currentPage}`
      : `${SITE_CONFIG.url}${basePath}`;

  const collectionJsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name:
      currentPage > 1
        ? `${preset.title} - Page ${currentPage} | ${SITE_CONFIG.name}`
        : `${preset.title} | ${SITE_CONFIG.name}`,
    url: pageUrl,
    description: preset.description,
  };

  return (
    <div className="pt-4">
      {/* Inject sanitized JSON-LD structured data (escape '<' to prevent script-breakout XSS) */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(collectionJsonLd).replace(/</g, "\\u003c"),
        }}
      />

      {/* Stream sorted video grid with skeleton fallback */}
      <Suspense
        key={`videos-${normalizedSlug}-page-${currentPage}`}
        fallback={
          <VideoGridSkeleton
            count={itemsPerPage}
            showTitle={true}
            showCategoryRow={false}
          />
        }
      >
        <FilteredVideosContent preset={preset} currentPage={currentPage} />
      </Suspense>
    </div>
  );
}
