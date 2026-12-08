import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getGridVideos, VideoSortBy } from "@/services/video.service";
import { getFeaturedOrTrendingCategories } from "@/services/category.service";
import type { CategoryItem } from "@/components/common/CategoryRowScroller";
import VideoListingClient from "@/components/video/VideoListingClient";
import { toTitleCase } from "@/utils/formatString";
import { PAGINATION_CONFIG } from "@/constants/paginationConfig";
import { SITE_CONFIG } from "@/constants/siteConfig";
import { constructMetadata } from "@/utils/seo";
import { EntityPageViewTracker } from "@/components/analytics/EntityPageViewTracker";

/** Enable Incremental Static Regeneration (ISR) with a 60-second revalidation window. */
export const revalidate = 60;

interface CategoryVideosProps {
  params: Promise<{ slug: string }>;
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
 * Generates dynamic SEO metadata for a category page, returning a no-indexed
 * fallback when the category has no published videos.
 */
export async function generateMetadata({
  params,
}: CategoryVideosProps): Promise<Metadata> {
  const { slug } = await params;
  const normalizedSlug = decodeURIComponent(slug || "")
    .trim()
    .toLowerCase();

  if (!normalizedSlug) {
    return constructMetadata({
      title: "Category Not Found",
      description: `The requested video category could not be found on ${SITE_CONFIG.name}.`,
      path: "/categories",
      noIndex: true,
    });
  }

  // Verify the category has published videos before indexing
  const initialCheck = await getGridVideos({
    limit: itemsPerPage,
    page: 1,
    categorySlug: normalizedSlug,
    sortBy: VideoSortBy.LATEST,
  });

  if (initialCheck.totalVideos === 0) {
    return constructMetadata({
      title: "Category Not Found",
      description: `The requested video category could not be found on ${SITE_CONFIG.name}.`,
      path: `/videos/category/${normalizedSlug}`,
      noIndex: true,
    });
  }

  const formattedName = formatCategoryTitle(normalizedSlug);
  const basePath = `/videos/category/${normalizedSlug}`;

  return constructMetadata({
    title: `${formattedName} Adult Videos - Free HD & 4K Streaming`,
    description: `Watch the latest and most popular ${formattedName} adult videos in HD & 4K on ${SITE_CONFIG.name}. Browse full-length ${formattedName} scenes updated daily.`,
    path: basePath,
    keywords: [
      `${formattedName} videos`,
      `${formattedName} adult videos`,
      `HD ${formattedName} scenes`,
      `4K ${formattedName} videos`,
      `${formattedName} ${SITE_CONFIG.name}`,
      `Watch ${formattedName} online`,
    ],
  });
}

/**
 * Canonical Category Videos Page (Page 1)
 * Renders CollectionPage JSON-LD structured data, category analytics tracking,
 * and the paginated category video grid.
 */
export default async function CategoryVideos({ params }: CategoryVideosProps) {
  const { slug } = await params;
  const categorySlug = decodeURIComponent(slug || "")
    .trim()
    .toLowerCase();

  if (!categorySlug) {
    notFound();
  }

  const [videoResponse, categories] = await Promise.all([
    getGridVideos({
      limit: itemsPerPage,
      page: 1,
      categorySlug,
      sortBy: VideoSortBy.LATEST,
    }),
    fetchCategories(),
  ]);

  if (videoResponse.totalVideos === 0) {
    notFound();
  }

  const formattedName = formatCategoryTitle(categorySlug);
  const pageUrl = `${SITE_CONFIG.url}/videos/category/${categorySlug}`;

  // Schema.org CollectionPage structured data for search engine rich results
  const collectionJsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: `${formattedName} Videos | ${SITE_CONFIG.name}`,
    url: pageUrl,
    description: `Browse latest and popular ${formattedName} HD & 4K videos on ${SITE_CONFIG.name}.`,
  };

  return (
    <div className="pt-4">
      {/* Screen-reader heading for accessibility and document outline hierarchy */}
      <h1 className="sr-only">
        {formattedName} Adult Videos - Free HD & 4K Streaming on{" "}
        {SITE_CONFIG.name}
      </h1>

      {/* Escape `<` to prevent premature script tag termination */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(collectionJsonLd).replace(/</g, "\\u003c"),
        }}
      />

      {/* Record category page view */}
      <EntityPageViewTracker targetType="category" targetSlug={categorySlug} />

      <VideoListingClient
        initialCategories={categories}
        initialVideoResponse={videoResponse}
      />
    </div>
  );
}
