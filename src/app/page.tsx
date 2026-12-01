import type { Metadata } from "next";
import { Suspense } from "react";
import { getFeaturedOrTrendingCategories } from "@/services/category.service";
import { getGridVideos, VideoSortBy } from "@/services/video.service";
import type { CategoryItem } from "@/components/common/CategoryRowScroller";
import VideoListingClient from "@/components/video/VideoListingClient";
import { VideoGridSkeleton } from "@/components/skeletons/VideoGridSkeleton";
import { PAGINATION_CONFIG } from "@/constants/paginationConfig";
import { SITE_CONFIG } from "@/constants/siteConfig";
import { constructMetadata } from "@/utils/seo";
import { toTitleCase } from "@/utils/formatString";

interface HomePageProps {
  searchParams: Promise<{
    category?: string;
    page?: string;
  }>;
}

const MAX_HOME_PAGE = 500;

/**
 * Normalizes and validates the `page` query parameter safely.
 */
function parsePageParam(rawPage?: string): number {
  const parsed = Number(rawPage);
  if (!Number.isFinite(parsed) || parsed < 1) return 1;
  return Math.min(Math.floor(parsed), MAX_HOME_PAGE);
}

/**
 * Resolves consistent SEO titles, H1 heading, description, and canonical path
 * for both `generateMetadata` and `HomePage`.
 */
function resolveHomeSeoContext(rawCategory?: string, currentPage = 1) {
  const selectedCategory = rawCategory?.trim().toLowerCase();
  const hasValidCategory =
    Boolean(selectedCategory) && selectedCategory !== "all";
  const categoryLabel = hasValidCategory
    ? toTitleCase(selectedCategory!.replace(/-/g, " "))
    : "";

  const baseTitle = hasValidCategory
    ? `${categoryLabel} Videos - Free HD & 4K Streaming`
    : "Watch Free HD & 4K Adult Videos Online";

  const h1Title = hasValidCategory
    ? `${categoryLabel} Videos - Free HD & 4K Streaming`
    : `Watch Free HD & 4K Adult Videos Online on ${SITE_CONFIG.name}`;

  const description = hasValidCategory
    ? `Watch the latest full-length ${categoryLabel} videos in HD & 4K quality on ${SITE_CONFIG.name}. Updated daily with top models and studios.`
    : `Watch full-length HD & 4K adult videos free on ${SITE_CONFIG.name}. Browse thousands of exclusive scenes, top models, and top studios updated daily.`;

  const canonicalPath = hasValidCategory
    ? `/videos/category/${selectedCategory}`
    : "/";

  return {
    selectedCategory,
    baseTitle:
      currentPage > 1 ? `${baseTitle} (Page ${currentPage})` : baseTitle,
    h1Title: currentPage > 1 ? `${h1Title} - Page ${currentPage}` : h1Title,
    description,
    canonicalPath,
  };
}

/**
 * Generates dynamic SEO metadata and canonical URL for the homepage.
 */
export async function generateMetadata({
  searchParams,
}: HomePageProps): Promise<Metadata> {
  const resolvedParams = await searchParams;
  const currentPage = parsePageParam(resolvedParams.page);
  const { baseTitle, description, canonicalPath } = resolveHomeSeoContext(
    resolvedParams.category,
    currentPage,
  );

  return constructMetadata({
    title: baseTitle,
    description,
    path: canonicalPath,
    noIndex: currentPage > 1,
  });
}

/**
 * Fetches top categories for the homepage horizontal category scroller.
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
 * Async server component that streams ONLY the paginated video grid inside Suspense,
 * keeping the category bar completely stable across filter & page transitions.
 */
async function HomeVideosStream({
  categories,
  selectedCategory,
  currentPage,
}: {
  categories: CategoryItem[];
  selectedCategory?: string;
  currentPage: number;
}) {
  const videoResponse = await getGridVideos({
    limit: PAGINATION_CONFIG.HOME_VIDEOS_LIMIT,
    page: currentPage,
    categorySlug:
      selectedCategory && selectedCategory !== "all"
        ? selectedCategory
        : undefined,
    sortBy: VideoSortBy.LATEST,
  });

  return (
    <VideoListingClient
      initialCategories={categories}
      initialVideoResponse={videoResponse}
    />
  );
}

/**
 * Homepage (Next.js 16 Server Component)
 */
export default async function HomePage({ searchParams }: HomePageProps) {
  const [resolvedParams, categories] = await Promise.all([
    searchParams,
    fetchCategories(),
  ]);

  const currentPage = parsePageParam(resolvedParams.page);
  const { selectedCategory, h1Title } = resolveHomeSeoContext(
    resolvedParams.category,
    currentPage,
  );

  return (
    <div className="pt-4">
      <h1 className="sr-only">{h1Title}</h1>

      <Suspense
        key={`${selectedCategory || "all"}-page-${currentPage}`}
        fallback={
          <VideoGridSkeleton
            count={PAGINATION_CONFIG.HOME_VIDEOS_LIMIT}
            showTitle={false}
            showCategoryRow={true}
          />
        }
      >
        <HomeVideosStream
          categories={categories}
          selectedCategory={selectedCategory}
          currentPage={currentPage}
        />
      </Suspense>
    </div>
  );
}
