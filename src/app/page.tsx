import type { Metadata } from "next";
import { getFeaturedOrTrendingCategories } from "@/services/category.service";
import { getGridVideos, VideoSortBy } from "@/services/video.service";
import type { CategoryItem } from "@/components/common/CategoryRowScroller";
import VideoListingClient from "@/components/video/VideoListingClient";
import { PAGINATION_CONFIG } from "@/constants/paginationConfig";
import { SITE_CONFIG } from "@/constants/siteConfig";
import { constructMetadata } from "@/utils/seo";

/** Enable Incremental Static Regeneration (ISR) with a 60-second revalidation window. */
export const revalidate = 60;

/**
 * Generates home page SEO metadata; optimized to 50-60 characters for search engines.
 */
export async function generateMetadata(): Promise<Metadata> {
  return constructMetadata({
    title: `Watch Free HD & 4K Adult Videos & Full Scenes | ${SITE_CONFIG.name}`,
    description: `Watch free HD and 4K adult videos on ${SITE_CONFIG.name}. Browse thousands of full scenes, popular stars, and top studios with daily updates.`,
    path: "/",
  });
}

/**
 * Fetches top categories ordered by video count for the home scroller.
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
 * Home Page (ISR-enabled Server Component)
 * Loads initial categories and latest videos in parallel and passes them to `VideoListingClient`.
 */
export default async function HomePage() {
  const [categories, videoResponse] = await Promise.all([
    fetchCategories(),
    getGridVideos({
      limit: PAGINATION_CONFIG.HOME_VIDEOS_LIMIT,
      page: 1,
      sortBy: VideoSortBy.LATEST,
    }),
  ]);

  return (
    <div className="pt-4">
      {/* Screen-reader H1 for primary page heading hierarchy */}
      <h1 className="sr-only">
        Watch Free HD & 4K Adult Videos & Full Scenes on {SITE_CONFIG.name}
      </h1>
      <VideoListingClient
        initialCategories={categories}
        initialVideoResponse={videoResponse}
      />
    </div>
  );
}
