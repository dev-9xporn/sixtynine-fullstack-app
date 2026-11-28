import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getGridVideos, VideoSortBy } from "@/services/video.service";
import VideoListingClient from "@/components/video/VideoListingClient";
import { toTitleCase } from "@/utils/formatString";
import { VideoGridSkeleton } from "@/components/skeletons/VideoGridSkeleton";
import { PAGINATION_CONFIG } from "@/constants/paginationConfig";
import { SITE_CONFIG } from "@/constants/siteConfig";
import { constructMetadata } from "@/utils/seo";
import { EntityPageViewTracker } from "@/components/analytics/EntityPageViewTracker";

interface CategoryVideosProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
}

const itemsPerPage = PAGINATION_CONFIG.CATEGORY_VIDEOS_LIMIT;

/**
 * Formats a URL-friendly category slug into a displayable title.
 */
function formatCategoryTitle(slug: string): string {
  return slug ? toTitleCase(slug.replace(/-/g, " ")) : "Category";
}

/**
 * Generates pagination-aware dynamic SEO metadata for category video feeds.
 * Marks empty or non-existent categories as `noindex` before `notFound()` renders.
 */
export async function generateMetadata({
  params,
  searchParams,
}: CategoryVideosProps): Promise<Metadata> {
  const [{ slug }, { page }] = await Promise.all([params, searchParams]);
  const normalizedSlug = decodeURIComponent(slug || "")
    .trim()
    .toLowerCase();
  const currentPage = Math.max(1, Math.floor(Number(page) || 1));

  if (!normalizedSlug) {
    return constructMetadata({
      title: "Category Not Found",
      description: `The requested video category could not be found on ${SITE_CONFIG.name}.`,
      path: "/categories",
      noIndex: true,
    });
  }

  // Verify category existence using the same cached query signature as page 1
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

  const title =
    currentPage > 1
      ? `${formattedName} Adult Videos & HD Scenes - Page ${currentPage}`
      : `${formattedName} Adult Videos - Free HD & 4K Streaming`;

  return constructMetadata({
    title,
    description: `Watch the latest and most popular ${formattedName} adult videos in HD & 4K on ${SITE_CONFIG.name}. Browse full-length ${formattedName} scenes updated daily.`,
    path: currentPage > 1 ? `${basePath}?page=${currentPage}` : basePath,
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
 * Async Server Component that fetches paginated category videos inside a
 * Suspense boundary and records category view analytics.
 */
async function CategoryVideosContent({
  categorySlug,
  currentPage,
}: {
  categorySlug: string;
  currentPage: number;
}) {
  const videoResponse = await getGridVideos({
    limit: itemsPerPage,
    page: currentPage,
    categorySlug,
    sortBy: VideoSortBy.LATEST,
  });

  // Trigger a 404 page if the category has no published videos on page 1
  if (videoResponse.totalVideos === 0 && currentPage === 1) {
    notFound();
  }

  const formattedCategoryName = formatCategoryTitle(categorySlug);

  return (
    <>
      {/* Record category view analytics */}
      <EntityPageViewTracker targetType="category" targetSlug={categorySlug} />

      <VideoListingClient
        initialCategories={undefined}
        initialVideoResponse={videoResponse}
        headerTitle={`${formattedCategoryName} Videos`}
      />
    </>
  );
}

/**
 * Category Videos Page (Server Component)
 * Resolves route parameters, injects CollectionPage JSON-LD structured data,
 * and streams paginated category videos via React Suspense.
 */
export default async function CategoryVideos({
  params,
  searchParams,
}: CategoryVideosProps) {
  const [resolvedParams, resolvedSearch] = await Promise.all([
    params,
    searchParams,
  ]);

  const categorySlug = decodeURIComponent(resolvedParams.slug || "")
    .trim()
    .toLowerCase();

  if (!categorySlug) {
    notFound();
  }

  const currentPage = Math.max(1, Math.floor(Number(resolvedSearch.page) || 1));
  const formattedName = formatCategoryTitle(categorySlug);
  const basePath = `/videos/category/${categorySlug}`;
  const pageUrl =
    currentPage > 1
      ? `${SITE_CONFIG.url}${basePath}?page=${currentPage}`
      : `${SITE_CONFIG.url}${basePath}`;

  const collectionJsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name:
      currentPage > 1
        ? `${formattedName} Videos - Page ${currentPage} | ${SITE_CONFIG.name}`
        : `${formattedName} Videos | ${SITE_CONFIG.name}`,
    url: pageUrl,
    description: `Browse latest and popular ${formattedName} HD & 4K videos on ${SITE_CONFIG.name}.`,
  };

  return (
    <div className="pt-4">
      {/* Inject sanitized JSON-LD structured data (escape '<' to prevent script-breakout XSS) */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(collectionJsonLd).replace(/</g, "\\u003c"),
        }}
      />

      {/* Stream paginated category video grid with skeleton fallback */}
      <Suspense
        key={`${categorySlug}-page-${currentPage}`}
        fallback={
          <VideoGridSkeleton
            count={itemsPerPage}
            showTitle={true}
            showCategoryRow={false}
          />
        }
      >
        <CategoryVideosContent
          categorySlug={categorySlug}
          currentPage={currentPage}
        />
      </Suspense>
    </div>
  );
}