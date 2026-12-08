import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageWrapper } from "@/components/common/PageWrapper";
import { StudioProfileContent } from "@/components/studios/StudioProfileContent";
import { StudioProfileSchema } from "@/components/seo/StudioProfileSchema";
import { EntityPageViewTracker } from "@/components/analytics/EntityPageViewTracker";
import { PAGINATION_CONFIG } from "@/constants/paginationConfig";
import { SITE_CONFIG } from "@/constants/siteConfig";
import {
  getStudioHeaderBySlug,
  getStudioProfileDetails,
} from "@/services/studio.service";
import { constructMetadata } from "@/utils/seo";

/** Enable Incremental Static Regeneration (ISR) with a 60-second revalidation window. */
export const revalidate = 60;

interface StudioPreviewPageProps {
  params: Promise<{ slug: string }>;
}

const itemsPerPage = PAGINATION_CONFIG.STUDIOS_GRID_VIDEO_LIMIT;

/**
 * Generates dynamic SEO metadata, OpenGraph tags, and indexing rules
 * for an individual studio profile page.
 */
export async function generateMetadata({
  params,
}: StudioPreviewPageProps): Promise<Metadata> {
  const { slug } = await params;
  const normalizedSlug = decodeURIComponent(slug || "")
    .trim()
    .toLowerCase();

  // Fetch lightweight studio header metadata without loading the full video grid
  const studioHeader = await getStudioHeaderBySlug(normalizedSlug);

  if (!studioHeader) {
    return constructMetadata({
      title: "Studio Not Found",
      description: `The requested studio channel could not be found on ${SITE_CONFIG.name}.`,
      path: `/studios/${encodeURIComponent(normalizedSlug)}`,
      noIndex: true,
    });
  }

  const title =
    studioHeader.seo?.metaTitle ||
    `${studioHeader.name} - Official Studio Channel & Full HD Videos`;

  const basePath = `/studios/${studioHeader.slug || normalizedSlug}`;

  return constructMetadata({
    title,
    description:
      studioHeader.seo?.metaDescription ||
      `Watch exclusive HD & 4K videos from ${studioHeader.name} on ${SITE_CONFIG.name}.`,
    path: basePath,
    image: studioHeader.media?.coverImage?.url || studioHeader.media?.logo?.url,
    keywords: studioHeader.seo?.keywords || [],
    noIndex: !studioHeader.isPublic,
  });
}

/**
 * Studio Profile Page (Page 1)
 * Renders the studio banner, JSON-LD structured data, analytics tracker,
 * and paginated studio video catalog.
 */
export default async function StudioItemPreviewPage({
  params,
}: StudioPreviewPageProps) {
  const { slug } = await params;
  const normalizedSlug = decodeURIComponent(slug || "")
    .trim()
    .toLowerCase();

  const studioData = await getStudioProfileDetails({
    slug: normalizedSlug,
    page: 1,
    limit: itemsPerPage,
  });

  if (!studioData) {
    notFound();
  }

  return (
    <PageWrapper className="space-y-6 sm:space-y-8">
      {/* Record studio profile page view */}
      <EntityPageViewTracker
        targetType="studio"
        targetSlug={studioData.slug || normalizedSlug}
      />

      {/* Inject structured JSON-LD schema for search engines */}
      <StudioProfileSchema
        name={studioData.name}
        slug={studioData.slug || normalizedSlug}
        description={studioData.description}
        logo={studioData.media?.logo?.url}
        totalVideos={studioData.totalVideos}
      />

      {/* Render studio header and paginated video listing */}
      <StudioProfileContent
        limit={itemsPerPage}
        slug={normalizedSlug}
        page={1}
      />
    </PageWrapper>
  );
}