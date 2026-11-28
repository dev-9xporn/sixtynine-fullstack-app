import type { Metadata } from "next";
import { Suspense } from "react";
import { PageWrapper } from "@/components/common/PageWrapper";
import { ModelProfileContent } from "@/components/models/ModelProfileContent";
import { ModelProfileSkeleton } from "@/components/skeletons/ModelProfileSkeleton";
import { ModelProfileSchema } from "@/components/seo/ModelProfileSchema";
import { EntityPageViewTracker } from "@/components/analytics/EntityPageViewTracker";
import { PAGINATION_CONFIG } from "@/constants/paginationConfig";
import { SITE_CONFIG } from "@/constants/siteConfig";
import {
  getModelHeaderBySlug,
  getModelProfileDetails,
} from "@/services/model.service";
import { constructMetadata } from "@/utils/seo";

interface ModelPreviewPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
}

const itemsPerPage = PAGINATION_CONFIG.MODELS_GRID_VIDEO_LIMIT;

/**
 * Generates dynamic SEO metadata, OpenGraph tags, and self-referencing canonical URLs
 * for an individual model profile page using a lightweight cached header query.
 */
export async function generateMetadata({
  params,
  searchParams,
}: ModelPreviewPageProps): Promise<Metadata> {
  const [{ slug }, { page }] = await Promise.all([params, searchParams]);
  const normalizedSlug = decodeURIComponent(slug || "")
    .trim()
    .toLowerCase();
  const currentPage = Math.max(1, Math.floor(Number(page) || 1));

  const modelHeader = await getModelHeaderBySlug(normalizedSlug);

  // Return no-index fallback metadata when the model profile does not exist
  if (!modelHeader) {
    return constructMetadata({
      title: "Model Not Found",
      description: `The requested model profile could not be found on ${SITE_CONFIG.name}.`,
      path: `/models/${encodeURIComponent(normalizedSlug)}`,
      noIndex: true,
    });
  }

  const baseTitle =
    modelHeader.seo?.metaTitle ||
    `${modelHeader.name} - Official Profile & HD Videos`;
  const pageTitle =
    currentPage > 1 ? `${baseTitle} - Page ${currentPage}` : baseTitle;
  const canonicalPath =
    currentPage > 1
      ? `/models/${modelHeader.slug}?page=${currentPage}`
      : `/models/${modelHeader.slug}`;

  return constructMetadata({
    title: pageTitle,
    description:
      modelHeader.seo?.metaDescription ||
      modelHeader.bio ||
      `Watch exclusive HD & 4K videos featuring ${modelHeader.name} on ${SITE_CONFIG.name}.`,
    path: canonicalPath,
    image: modelHeader.media?.avatar?.url || modelHeader.media?.coverImage?.url,
    type: "profile",
    keywords: modelHeader.seo?.keywords || [],
    noIndex: Boolean(modelHeader.seo?.isNoIndex),
  });
}

/**
 * Model Profile Page (Server Component)
 * Resolves route parameters, injects JSON-LD structured data, tracks entity views,
 * and streams paginated model videos via React Suspense.
 */
export default async function ModelItemPreviewPage({
  params,
  searchParams,
}: ModelPreviewPageProps) {
  // Resolve route and query parameters in parallel
  const [{ slug }, { page }] = await Promise.all([params, searchParams]);
  const normalizedSlug = decodeURIComponent(slug || "")
    .trim()
    .toLowerCase();
  const currentPage = Math.max(1, Math.floor(Number(page) || 1));

  // Fetch cached model profile details for analytics and Schema.org JSON-LD injection
  const modelData = await getModelProfileDetails({
    slug: normalizedSlug,
    page: currentPage,
    limit: itemsPerPage,
  });

  return (
    <PageWrapper className="space-y-6 sm:space-y-8">
      {/* Record model profile page view only when a valid model exists */}
      {modelData && (
        <EntityPageViewTracker
          targetType="model"
          targetSlug={modelData.slug || normalizedSlug}
        />
      )}

      {/* Inject Person/Profile JSON-LD structured data for search engine rich results */}
      {modelData && (
        <ModelProfileSchema
          name={modelData.name}
          slug={modelData.slug || normalizedSlug}
          bio={modelData.bio}
          profileImage={modelData.media?.avatar?.url}
          country={modelData.countryOfBirth || modelData.nationality?.[0]}
          gender={modelData.gender}
          aliases={modelData.aliases}
          socialLinks={modelData.socialLinks}
          totalVideos={modelData.totalVideos}
        />
      )}

      {/* Stream model header and paginated video grid with skeleton fallback */}
      <Suspense
        key={`${normalizedSlug}-page-${currentPage}`}
        fallback={<ModelProfileSkeleton videoCount={8} />}
      >
        <ModelProfileContent
          limit={itemsPerPage}
          slug={normalizedSlug}
          page={currentPage}
        />
      </Suspense>
    </PageWrapper>
  );
}