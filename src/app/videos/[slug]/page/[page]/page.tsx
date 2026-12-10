import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getGridVideos, VideoSortBy } from "@/services/video.service";
import VideoListingClient from "@/components/video/VideoListingClient";
import { PAGINATION_CONFIG } from "@/constants/paginationConfig";
import { SITE_CONFIG } from "@/constants/siteConfig";
import { constructMetadata } from "@/utils/seo";

/** Enable Incremental Static Regeneration (ISR) with a 60-second revalidation window. */
export const revalidate = 60;

interface SortPaginatedPageProps {
  params: Promise<{ slug: string; page: string }>;
}

const itemsPerPage = PAGINATION_CONFIG.GRID_VIDEOS_LIMIT;

/** Maps URL feed slugs to display titles and backend sort enums. */
const SORT_MAP: Record<string, { title: string; sortBy: VideoSortBy }> = {
  trending: { title: "Trending Videos", sortBy: VideoSortBy.TRENDING },
  "most-viewed": {
    title: "Most Viewed Videos",
    sortBy: VideoSortBy.MOST_VIEWED,
  },
  "most-liked": { title: "Most Liked Videos", sortBy: VideoSortBy.MOST_LIKED },
  longest: { title: "Longest Videos", sortBy: VideoSortBy.LONGEST },
  shortest: { title: "Shortest Videos", sortBy: VideoSortBy.SHORTEST },
  oldest: { title: "Oldest Videos", sortBy: VideoSortBy.OLDEST },
};

/**
 * Generates no-indexed SEO metadata for paginated sort feed pages
 * so search engines consolidate ranking signals on page 1.
 */
export async function generateMetadata({
  params,
}: SortPaginatedPageProps): Promise<Metadata> {
  const { slug, page } = await params;
  const normalizedSlug = decodeURIComponent(slug || "")
    .trim()
    .toLowerCase();
  const currentPage = Math.max(1, Math.floor(Number(page) || 1));

  if (normalizedSlug === "latest") {
    return constructMetadata({
      title: `Latest Videos - Page ${currentPage}`,
      description: `Browse the latest HD & 4K videos on ${SITE_CONFIG.name} - Page ${currentPage}.`,
      path: currentPage > 1 ? `/page/${currentPage}` : "/",
      noIndex: true,
    });
  }

  const preset = SORT_MAP[normalizedSlug];

  if (!preset) {
    return constructMetadata({
      title: "Page Not Found",
      description: `The requested page could not be found on ${SITE_CONFIG.name}.`,
      path: `/videos/${normalizedSlug}`,
      noIndex: true,
    });
  }

  return constructMetadata({
    title: `${preset.title} - Page ${currentPage} | ${SITE_CONFIG.name}`,
    description: `Watch ${preset.title.toLowerCase()} in HD & 4K on ${SITE_CONFIG.name} - Page ${currentPage}.`,
    path: `/videos/${normalizedSlug}/page/${currentPage}`,
    noIndex: true,
  });
}

/**
 * Paginated Video Sort Feed Page (Page 2+)
 * Redirects `latest` to `/page/[page]`, validates the sort preset and page number,
 * and renders the paginated video grid.
 */
export default async function SortPaginatedPage({
  params,
}: SortPaginatedPageProps) {
  const { slug, page } = await params;
  const normalizedSlug = decodeURIComponent(slug || "")
    .trim()
    .toLowerCase();
  const currentPage = Math.floor(Number(page));

  if (!Number.isFinite(currentPage) || currentPage < 1) {
    notFound();
  }

  // Redirect legacy `/videos/latest/page/[page]` URLs to the clean home pagination `/page/[page]`
  if (normalizedSlug === "latest") {
    redirect(currentPage > 1 ? `/page/${currentPage}` : "/");
  }

  const preset = SORT_MAP[normalizedSlug];
  if (!preset) {
    notFound();
  }

  // Redirect page 1 to the canonical sort feed URL
  if (currentPage === 1) {
    redirect(
      normalizedSlug === "most-viewed"
        ? "/most-viewed"
        : `/videos/${normalizedSlug}`,
    );
  }

  const videoResponse = await getGridVideos({
    limit: itemsPerPage,
    page: currentPage,
    sortBy: preset.sortBy,
  });

  if (videoResponse.videos.length === 0) {
    notFound();
  }

  return (
    <div className="pt-4">
      <VideoListingClient
        initialVideoResponse={videoResponse}
        headerTitle={preset.title}
      />
    </div>
  );
}
