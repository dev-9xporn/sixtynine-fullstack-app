import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getGridVideos, VideoSortBy } from "@/services/video.service";
import VideoListingClient from "@/components/video/VideoListingClient";
import { PAGINATION_CONFIG } from "@/constants/paginationConfig";
import { SITE_CONFIG } from "@/constants/siteConfig";
import { constructMetadata } from "@/utils/seo";

export const revalidate = 60;

interface DynamicVideosPageProps {
  params: Promise<{ slug: string }>;
}

const itemsPerPage = PAGINATION_CONFIG.GRID_VIDEOS_LIMIT;

interface SortPresetConfig {
  title: string;
  sortBy: VideoSortBy;
  description: string;
  keywords: string[];
}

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

export function generateStaticParams() {
  return Object.keys(SORT_SLUGS)
    .filter((slug) => slug !== "most-viewed")
    .map((slug) => ({ slug }));
}

function normalizeSlug(rawSlug: string): string {
  return decodeURIComponent(rawSlug || "")
    .trim()
    .toLowerCase();
}

export async function generateMetadata({
  params,
}: DynamicVideosPageProps): Promise<Metadata> {
  const { slug } = await params;
  const normalizedSlug = normalizeSlug(slug);
  const preset = SORT_SLUGS[normalizedSlug];

  if (!preset) {
    return constructMetadata({
      title: "Redirecting...",
      description: `Redirecting to ${SITE_CONFIG.name}.`,
      path: `/videos/${normalizedSlug}`,
      noIndex: true,
    });
  }

  return constructMetadata({
    title: `${preset.title} - Free HD & 4K Streams Online`,
    description: preset.description,
    path: `/videos/${normalizedSlug}`,
    keywords: preset.keywords,
  });
}

export default async function DynamicVideosPage({
  params,
}: DynamicVideosPageProps) {
  const { slug } = await params;
  const normalizedSlug = normalizeSlug(slug);

  if (normalizedSlug === "most-viewed") {
    redirect("/most-viewed");
  }

  const preset = SORT_SLUGS[normalizedSlug];
  if (!preset || normalizedSlug === "latest") {
    redirect("/");
  }

  const videoResponse = await getGridVideos({
    limit: itemsPerPage,
    page: 1,
    sortBy: preset.sortBy,
  });

  const pageUrl = `${SITE_CONFIG.url}/videos/${normalizedSlug}`;

  const collectionJsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: `${preset.title} | ${SITE_CONFIG.name}`,
    url: pageUrl,
    description: preset.description,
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
        headerTitle={preset.title}
      />
    </div>
  );
}
