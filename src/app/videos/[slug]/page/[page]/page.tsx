import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getGridVideos, VideoSortBy } from "@/services/video.service";
import { getFeaturedOrTrendingCategories } from "@/services/category.service";
import type { CategoryItem } from "@/components/common/CategoryRowScroller";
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
  latest: { title: "Latest Videos", sortBy: VideoSortBy.LATEST },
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
 * Fetches top categories for the horizontal category scroller on the listing view.
 */
async function fetchCategories(): Promise<CategoryItem[]> {
  const categories = await getFeaturedOrTrendingCategories({
    limit: PAGINATION_CONFIG.HOME_CATEGORY_LIMIT,
    type: "all",
    sortBy: "videoCount",
  });

  return categories.map((cat) => ({
    id: cat.id,
    name: cat.name,
    slug: cat.slug,
  }));
}

/**
 * Pre-renders the first few paginated `latest` video pages at build time
 * to speed up initial navigation.
 */
export function generateStaticParams() {
  return [
    { slug: "latest", page: "2" },
    { slug: "latest", page: "3" },
    { slug: "latest", page: "4" },
    { slug: "latest", page: "5" },
  ];
}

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
 * Validates the sort preset and page number, redirects page 1 to the canonical
 * feed URL, and renders the paginated video grid.
 */
export default async function SortPaginatedPage({
  params,
}: SortPaginatedPageProps) {
  const { slug, page } = await params;
  const normalizedSlug = decodeURIComponent(slug || "")
    .trim()
    .toLowerCase();
  const currentPage = Math.floor(Number(page));
  const preset = SORT_MAP[normalizedSlug];

  if (!preset || !Number.isFinite(currentPage) || currentPage < 1) {
    notFound();
  }

  // Redirect page 1 to the canonical root or sort feed URL
  if (currentPage === 1) {
    redirect(normalizedSlug === "latest" ? "/" : `/videos/${normalizedSlug}`);
  }

  const isLatest = normalizedSlug === "latest";

  const [videoResponse, categories] = await Promise.all([
    getGridVideos({
      limit: isLatest ? PAGINATION_CONFIG.HOME_VIDEOS_LIMIT : itemsPerPage,
      page: currentPage,
      sortBy: preset.sortBy,
    }),
    isLatest ? fetchCategories() : Promise.resolve(undefined),
  ]);

  if (videoResponse.videos.length === 0) {
    notFound();
  }

  return (
    <div className="pt-4">
      <VideoListingClient
        initialCategories={categories}
        initialVideoResponse={videoResponse}
        headerTitle={isLatest ? undefined : preset.title}
      />
    </div>
  );
}