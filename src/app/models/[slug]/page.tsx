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

export const revalidate = 60;

interface ModelPreviewPageProps {
  params: Promise<{ slug: string }>;
}

const itemsPerPage = PAGINATION_CONFIG.MODELS_GRID_VIDEO_LIMIT;

export async function generateMetadata({
  params,
}: ModelPreviewPageProps): Promise<Metadata> {
  const { slug } = await params;
  const normalizedSlug = decodeURIComponent(slug || "").trim().toLowerCase();

  const modelHeader = await getModelHeaderBySlug(normalizedSlug);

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

  return constructMetadata({
    title: baseTitle,
    description:
      modelHeader.seo?.metaDescription ||
      modelHeader.bio ||
      `Watch exclusive HD & 4K videos featuring ${modelHeader.name} on ${SITE_CONFIG.name}.`,
    path: `/models/${modelHeader.slug}`,
    image: modelHeader.media?.avatar?.url || modelHeader.media?.coverImage?.url,
    type: "profile",
    keywords: modelHeader.seo?.keywords || [],
    noIndex: Boolean(modelHeader.seo?.isNoIndex),
  });
}

export default async function ModelItemPreviewPage({
  params,
}: ModelPreviewPageProps) {
  const { slug } = await params;
  const normalizedSlug = decodeURIComponent(slug || "").trim().toLowerCase();

  const modelData = await getModelProfileDetails({
    slug: normalizedSlug,
    page: 1,
    limit: itemsPerPage,
  });

  return (
    <PageWrapper className="space-y-6 sm:space-y-8">
      {modelData && (
        <EntityPageViewTracker
          targetType="model"
          targetSlug={modelData.slug || normalizedSlug}
        />
      )}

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

      <Suspense
        key={`${normalizedSlug}-page-1`}
        fallback={<ModelProfileSkeleton videoCount={8} />}
      >
        <ModelProfileContent
          limit={itemsPerPage}
          slug={normalizedSlug}
          page={1}
        />
      </Suspense>
    </PageWrapper>
  );
}