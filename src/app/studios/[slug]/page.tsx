import type { Metadata } from "next";
import { Suspense } from "react";
import { PageWrapper } from "@/components/common/PageWrapper";
import { StudioProfileContent } from "@/components/studios/StudioProfileContent";
import { StudioProfileSkeleton } from "@/components/skeletons/StudioProfileSkeleton";
import { StudioProfileSchema } from "@/components/seo/StudioProfileSchema";
import { EntityPageViewTracker } from "@/components/analytics/EntityPageViewTracker";
import { PAGINATION_CONFIG } from "@/constants/paginationConfig";
import { SITE_CONFIG } from "@/constants/siteConfig";
import {
  getStudioHeaderBySlug,
  getStudioProfileDetails,
} from "@/services/studio.service";
import { constructMetadata } from "@/utils/seo";

interface StudioPreviewPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
}

const itemsPerPage = PAGINATION_CONFIG.STUDIOS_GRID_VIDEO_LIMIT;

/**
 * Generates pagination-aware dynamic SEO metadata and OpenGraph tags
 * for an individual studio channel page using a lightweight cached header query.
 */
export async function generateMetadata({
  params,
  searchParams,
}: StudioPreviewPageProps): Promise<Metadata> {
  const [{ slug }, { page }] = await Promise.all([params, searchParams]);
  const normalizedSlug = decodeURIComponent(slug || "")
    .trim()
    .toLowerCase();
  const currentPage = Math.max(1, Math.floor(Number(page) || 1));

  const studioHeader = await getStudioHeaderBySlug(normalizedSlug);

  if (!studioHeader) {
    return constructMetadata({
      title: "Studio Not Found",
      description: `The requested studio channel could not be found on ${SITE_CONFIG.name}.`,
      path: `/studios/${encodeURIComponent(normalizedSlug)}`,
      noIndex: true,
    });
  }

  const baseTitle =
    studioHeader.seo?.metaTitle ||
    `${studioHeader.name} - Official Studio Channel & Full HD Videos`;
  const title =
    currentPage > 1 ? `${baseTitle} - Page ${currentPage}` : baseTitle;

  const basePath = `/studios/${studioHeader.slug || normalizedSlug}`;

  return constructMetadata({
    title,
    description:
      studioHeader.seo?.metaDescription ||
      `Watch exclusive HD & 4K videos from ${studioHeader.name} on ${SITE_CONFIG.name}.`,
    path: currentPage > 1 ? `${basePath}?page=${currentPage}` : basePath,
    image: studioHeader.media?.coverImage?.url || studioHeader.media?.logo?.url,
    keywords: studioHeader.seo?.keywords || [],
    noIndex: !studioHeader.isPublic,
  });
}

/**
 * Studio Profile Page (Server Component)
 * Resolves route parameters, injects JSON-LD structured data, tracks entity views,
 * and streams paginated studio videos via React Suspense.
 */
export default async function StudioItemPreviewPage({
  params,
  searchParams,
}: StudioPreviewPageProps) {
  const [{ slug }, { page }] = await Promise.all([params, searchParams]);
  const normalizedSlug = decodeURIComponent(slug || "")
    .trim()
    .toLowerCase();
  const currentPage = Math.max(1, Math.floor(Number(page) || 1));

  // Shares cached payload with StudioProfileContent for the active page
  const studioData = await getStudioProfileDetails({
    slug: normalizedSlug,
    page: currentPage,
    limit: itemsPerPage,
  });

  return (
    <PageWrapper className="space-y-6 sm:space-y-8">
      {/* Record studio profile page view only when a valid studio exists */}
      {studioData && (
        <EntityPageViewTracker
          targetType="studio"
          targetSlug={studioData.slug || normalizedSlug}
        />
      )}

      {/* Inject Organization/CollectionPage JSON-LD structured data for search engine rich results */}
      {studioData && (
        <StudioProfileSchema
          name={studioData.name}
          slug={studioData.slug || normalizedSlug}
          description={studioData.description}
          logo={studioData.media?.logo?.url}
          totalVideos={studioData.totalVideos}
        />
      )}

      {/* Stream studio header and paginated video grid with skeleton fallback */}
      <Suspense
        key={`${normalizedSlug}-page-${currentPage}`}
        fallback={<StudioProfileSkeleton videoCount={8} />}
      >
        <StudioProfileContent
          limit={itemsPerPage}
          slug={normalizedSlug}
          page={currentPage}
        />
      </Suspense>
    </PageWrapper>
  );
}
