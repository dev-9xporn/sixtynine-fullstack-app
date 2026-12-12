// src/app/page/[page]/page.tsx
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getFeaturedOrTrendingCategories } from "@/services/category.service";
import { getGridVideos, VideoSortBy } from "@/services/video.service";
import type { CategoryItem } from "@/components/common/CategoryRowScroller";
import VideoListingClient from "@/components/video/VideoListingClient";
import { PAGINATION_CONFIG } from "@/constants/paginationConfig";
import { SITE_CONFIG } from "@/constants/siteConfig";
import { constructMetadata } from "@/utils/seo";

export const revalidate = 60;

interface HomePaginatedPageProps {
  params: Promise<{ page: string }>;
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
}: HomePaginatedPageProps): Promise<Metadata> {
  const { page } = await params;
  const currentPage = Math.floor(Number(page));

  if (!Number.isFinite(currentPage) || currentPage < 2) {
    return constructMetadata({
      title: "Page Not Found",
      description: `The requested page could not be found on ${SITE_CONFIG.name}.`,
      path: "/",
      noIndex: true,
    });
  }

  return constructMetadata({
    title: `Watch Free HD & 4K Adult Videos - Page ${currentPage} | ${SITE_CONFIG.name}`,
    description: `Browse free HD and 4K adult videos and full scenes on ${SITE_CONFIG.name} - Page ${currentPage}.`,
    path: `/page/${currentPage}`,
    noIndex: true,
  });
}

export default async function HomePaginatedPage({
  params,
}: HomePaginatedPageProps) {
  const { page } = await params;
  const currentPage = Math.floor(Number(page));

  if (!Number.isFinite(currentPage) || currentPage < 1) {
    notFound();
  }

  if (currentPage === 1) {
    redirect("/");
  }

  const [categories, videoResponse] = await Promise.all([
    fetchCategories(),
    getGridVideos({
      limit: PAGINATION_CONFIG.HOME_VIDEOS_LIMIT,
      page: currentPage,
      sortBy: VideoSortBy.LATEST,
    }),
  ]);

  if (videoResponse.videos.length === 0) {
    notFound();
  }

  return (
    <div className="pt-4">
      <h1 className="sr-only">
        Watch Free HD & 4K Adult Videos - Page {currentPage} on{" "}
        {SITE_CONFIG.name}
      </h1>
      <VideoListingClient
        initialCategories={categories}
        initialVideoResponse={videoResponse}
      />
    </div>
  );
}
