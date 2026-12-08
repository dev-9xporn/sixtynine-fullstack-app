import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getGridVideos, VideoSortBy } from "@/services/video.service";
import { getFeaturedOrTrendingCategories } from "@/services/category.service";
import type { CategoryItem } from "@/components/common/CategoryRowScroller";
import VideoListingClient from "@/components/video/VideoListingClient";
import { toTitleCase } from "@/utils/formatString";
import { PAGINATION_CONFIG } from "@/constants/paginationConfig";
import { SITE_CONFIG } from "@/constants/siteConfig";
import { constructMetadata } from "@/utils/seo";

/** Enable Incremental Static Regeneration (ISR) with a 60-second revalidation window. */
export const revalidate = 60;

interface CategoryPaginatedProps {
  params: Promise<{ slug: string; page: string }>;
}

const itemsPerPage = PAGINATION_CONFIG.CATEGORY_VIDEOS_LIMIT;

/**
 * Converts a hyphenated category slug into a human-readable title.
 */
function formatCategoryTitle(slug: string): string {
  return slug ? toTitleCase(slug.replace(/-/g, " ")) : "Category";
}

/**
 * Fetches featured/trending categories for the category filter scroller.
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
 * Generates no-indexed SEO metadata for paginated category archive pages
 * to avoid duplicate indexation of paginated views.
 */
export async function generateMetadata({
  params,
}: CategoryPaginatedProps): Promise<Metadata> {
  const { slug, page } = await params;
  const normalizedSlug = decodeURIComponent(slug || "")
    .trim()
    .toLowerCase();
  const currentPage = Math.max(1, Math.floor(Number(page) || 1));
  const formattedName = formatCategoryTitle(normalizedSlug);

  return constructMetadata({
    title: `${formattedName} Adult Videos & HD Scenes - Page ${currentPage}`,
    description: `Watch the latest and most popular ${formattedName} adult videos in HD & 4K on ${SITE_CONFIG.name} - Page ${currentPage}.`,
    path: `/videos/category/${normalizedSlug}/page/${currentPage}`,
    noIndex: true,
  });
}

/**
 * Paginated Category Videos Page (Page 2+)
 * Redirects page 1 back to the canonical category URL and renders paginated videos.
 */
export default async function CategoryPaginatedPage({
  params,
}: CategoryPaginatedProps) {
  const { slug, page } = await params;
  const categorySlug = decodeURIComponent(slug || "")
    .trim()
    .toLowerCase();
  const currentPage = Math.floor(Number(page));

  if (!categorySlug || !Number.isFinite(currentPage) || currentPage < 1) {
    notFound();
  }

  // Redirect page 1 to the canonical category archive URL
  if (currentPage === 1) {
    redirect(`/videos/category/${categorySlug}`);
  }

  const [videoResponse, categories] = await Promise.all([
    getGridVideos({
      limit: itemsPerPage,
      page: currentPage,
      categorySlug,
      sortBy: VideoSortBy.LATEST,
    }),
    fetchCategories(),
  ]);

  if (videoResponse.videos.length === 0) {
    notFound();
  }

  const formattedName = formatCategoryTitle(categorySlug);

  return (
    <div className="pt-4">
      {/* Screen-reader heading for accessibility and document outline hierarchy */}
      <h1 className="sr-only">
        {formattedName} Adult Videos - Page {currentPage} on {SITE_CONFIG.name}
      </h1>

      <VideoListingClient
        initialCategories={categories}
        initialVideoResponse={videoResponse}
      />
    </div>
  );
}
