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

export const revalidate = 60;

interface CategoryPaginatedProps {
  params: Promise<{ slug: string; page: string }>;
}

const itemsPerPage = PAGINATION_CONFIG.CATEGORY_VIDEOS_LIMIT;

function formatCategoryTitle(slug: string): string {
  return slug ? toTitleCase(slug.replace(/-/g, " ")) : "Category";
}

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
    title: `${formattedName} Videos - Page ${currentPage} | ${SITE_CONFIG.name}`,
    description: `Watch ${formattedName} HD & 4K adult videos on ${SITE_CONFIG.name} - Page ${currentPage}.`,
    path: `/videos/category/${normalizedSlug}/page/${currentPage}`,
    noIndex: true,
  });
}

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

  if (currentPage === 1) {
    redirect(`/videos/category/${encodeURIComponent(categorySlug)}`);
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

  return (
    <div className="pt-4">
      <VideoListingClient
        key={`${categorySlug}-page-${currentPage}`}
        initialCategories={categories}
        initialVideoResponse={videoResponse}
      />
    </div>
  );
}