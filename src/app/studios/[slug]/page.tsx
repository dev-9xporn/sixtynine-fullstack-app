import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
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

export const revalidate = 60;

interface StudioPreviewPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
}

const itemsPerPage = PAGINATION_CONFIG.STUDIOS_GRID_VIDEO_LIMIT;

export async function generateMetadata({
  params,
}: StudioPreviewPageProps): Promise<Metadata> {
  const { slug } = await params;
  const normalizedSlug = decodeURIComponent(slug || "")
    .trim()
    .toLowerCase();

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

export default async function StudioItemPreviewPage({
  params,
  searchParams,
}: StudioPreviewPageProps) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const normalizedSlug = decodeURIComponent(slug || "")
    .trim()
    .toLowerCase();
  const queryPage = Math.floor(Number(query.page) || 1);

  if (Number.isFinite(queryPage) && queryPage > 1) {
    redirect(
      `/studios/${encodeURIComponent(normalizedSlug)}/page/${queryPage}`,
    );
  }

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
      <EntityPageViewTracker
        targetType="studio"
        targetSlug={studioData.slug || normalizedSlug}
      />

      <StudioProfileSchema
        name={studioData.name}
        slug={studioData.slug || normalizedSlug}
        description={studioData.description}
        logo={studioData.media?.logo?.url}
        totalVideos={studioData.totalVideos}
      />

      <StudioProfileContent initialData={studioData} />
    </PageWrapper>
  );
}
