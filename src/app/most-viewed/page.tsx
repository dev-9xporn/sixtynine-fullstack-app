import type { Metadata } from "next";
import { Suspense } from "react";
import { getGridVideos, VideoSortBy } from "@/services/video.service";
import VideoListingClient from "@/components/video/VideoListingClient";
import { VideoGridSkeleton } from "@/components/skeletons/VideoGridSkeleton";
import { PAGINATION_CONFIG } from "@/constants/paginationConfig";
import { SITE_CONFIG } from "@/constants/siteConfig";
import { constructMetadata } from "@/utils/seo";

interface MostViewedVideosProps {
  searchParams: Promise<{
    page?: string;
  }>;
}

const itemsPerPage = PAGINATION_CONFIG.GRID_VIDEOS_LIMIT;
const BASE_PATH = "/most-viewed";

/**
 * Generates pagination-aware SEO metadata and canonical paths
 * for the Most Viewed Videos listing route.
 */
export async function generateMetadata({
  searchParams,
}: MostViewedVideosProps): Promise<Metadata> {
  const { page } = await searchParams;
  const currentPage = Math.max(1, Math.floor(Number(page) || 1));

  // Append page number to the title on paginated views to prevent duplicate title tags
  const title =
    currentPage > 1
      ? `Most Viewed Videos & Top Popular Releases - Page ${currentPage}`
      : "Most Viewed Videos & Top Popular HD/4K Releases";

  return constructMetadata({
    title,
    description: `Watch the most viewed videos, top trending hits, and fan-favorite HD & 4K releases on ${SITE_CONFIG.name}. Stream the highest-viewed scenes in ultra HD.`,
    path: currentPage > 1 ? `${BASE_PATH}?page=${currentPage}` : BASE_PATH,
    keywords: [
      `${SITE_CONFIG.name} most viewed videos`,
      "Most viewed videos",
      "Popular HD videos",
      "Top watched 4K scenes",
      "Trending videos",
      "Highest viewed videos",
    ],
  });
}

/**
 * Async Server Component that fetches paginated most-viewed videos
 * inside the Suspense boundary for non-blocking streaming.
 */
async function MostViewedVideosContent({
  currentPage,
}: {
  currentPage: number;
}) {
  const videoResponse = await getGridVideos({
    limit: itemsPerPage,
    page: currentPage,
    sortBy: VideoSortBy.MOST_VIEWED,
  });

  return (
    <VideoListingClient
      initialVideoResponse={videoResponse}
      headerTitle="Most Viewed Videos"
    />
  );
}

/**
 * Most Viewed Videos Page (Server Component)
 * Normalizes pagination params, injects CollectionPage JSON-LD structured data,
 * and streams the video grid via React Suspense.
 */
export default async function MostViewedVideosPage({
  searchParams,
}: MostViewedVideosProps) {
  const resolvedParams = await searchParams;
  const currentPage = Math.max(1, Math.floor(Number(resolvedParams.page) || 1));

  // Build pagination-aware CollectionPage JSON-LD schema for search engine rich results
  const pageUrl =
    currentPage > 1
      ? `${SITE_CONFIG.url}${BASE_PATH}?page=${currentPage}`
      : `${SITE_CONFIG.url}${BASE_PATH}`;

  const collectionJsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name:
      currentPage > 1
        ? `Most Viewed Videos - Page ${currentPage} | ${SITE_CONFIG.name}`
        : `Most Viewed Videos | ${SITE_CONFIG.name}`,
    url: pageUrl,
    description: `Most viewed HD & 4K video releases on ${SITE_CONFIG.name}.`,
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

      {/* Stream paginated video grid with skeleton fallback per page transition */}
      <Suspense
        key={`most-viewed-videos-page-${currentPage}`}
        fallback={
          <VideoGridSkeleton
            count={itemsPerPage}
            showTitle={true}
            showCategoryRow={false}
          />
        }
      >
        <MostViewedVideosContent currentPage={currentPage} />
      </Suspense>
    </div>
  );
}
