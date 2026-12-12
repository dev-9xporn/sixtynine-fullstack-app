import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getGridVideos, VideoSortBy } from "@/services/video.service";
import VideoListingClient from "@/components/video/VideoListingClient";
import { PAGINATION_CONFIG } from "@/constants/paginationConfig";
import { SITE_CONFIG } from "@/constants/siteConfig";
import { constructMetadata } from "@/utils/seo";

export const revalidate = 60;

interface MostViewedVideosProps {
  searchParams: Promise<{ page?: string }>;
}

const itemsPerPage = PAGINATION_CONFIG.GRID_VIDEOS_LIMIT;
const BASE_PATH = "/most-viewed";

export async function generateMetadata(): Promise<Metadata> {
  return constructMetadata({
    title: "Most Viewed Adult Videos & Top Popular HD/4K Releases",
    description: `Watch the most viewed videos, top trending hits, and fan-favorite HD & 4K releases on ${SITE_CONFIG.name}. Stream the highest-viewed scenes in ultra HD.`,
    path: BASE_PATH,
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

export default async function MostViewedVideosPage({
  searchParams,
}: MostViewedVideosProps) {
  const resolvedParams = await searchParams;
  const currentPage = Math.max(1, Math.floor(Number(resolvedParams.page) || 1));

  if (currentPage > 1) {
    redirect(`/videos/most-viewed/page/${currentPage}`);
  }

  const videoResponse = await getGridVideos({
    limit: itemsPerPage,
    page: 1,
    sortBy: VideoSortBy.MOST_VIEWED,
  });

  const collectionJsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: `Most Viewed Videos | ${SITE_CONFIG.name}`,
    url: `${SITE_CONFIG.url}${BASE_PATH}`,
    description: `Most viewed HD & 4K video releases on ${SITE_CONFIG.name}.`,
  };

  return (
    <div className="pt-4">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(collectionJsonLd).replace(/</g, "\\u003c"),
        }}
      />

      <VideoListingClient
        initialVideoResponse={videoResponse}
        headerTitle="Most Viewed Videos"
      />
    </div>
  );
}
