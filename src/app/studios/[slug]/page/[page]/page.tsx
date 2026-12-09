import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { PageWrapper } from "@/components/common/PageWrapper";
import { StudioProfileContent } from "@/components/studios/StudioProfileContent";
import { PAGINATION_CONFIG } from "@/constants/paginationConfig";
import { SITE_CONFIG } from "@/constants/siteConfig";
import { getStudioHeaderBySlug } from "@/services/studio.service";
import { constructMetadata } from "@/utils/seo";

export const revalidate = 60;

interface StudioPaginatedPageProps {
  params: Promise<{ slug: string; page: string }>;
}

const itemsPerPage = PAGINATION_CONFIG.STUDIOS_GRID_VIDEO_LIMIT;

export async function generateMetadata({
  params,
}: StudioPaginatedPageProps): Promise<Metadata> {
  const { slug, page } = await params;
  const normalizedSlug = decodeURIComponent(slug || "").trim().toLowerCase();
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

  return constructMetadata({
    title: `${baseTitle} - Page ${currentPage}`,
    description:
      studioHeader.seo?.metaDescription ||
      `Watch exclusive HD & 4K videos from ${studioHeader.name} on ${SITE_CONFIG.name} - Page ${currentPage}.`,
    path: `/studios/${studioHeader.slug}/page/${currentPage}`,
    noIndex: true,
  });
}

export default async function StudioPaginatedPage({
  params,
}: StudioPaginatedPageProps) {
  const { slug, page } = await params;
  const normalizedSlug = decodeURIComponent(slug || "").trim().toLowerCase();
  const currentPage = Math.floor(Number(page));

  if (!Number.isFinite(currentPage) || currentPage < 1) {
    notFound();
  }

  if (currentPage === 1) {
    redirect(`/studios/${encodeURIComponent(normalizedSlug)}`);
  }

  return (
    <PageWrapper className="space-y-6 sm:space-y-8">
      <Suspense key={`${normalizedSlug}-page-${currentPage}`}>
        <StudioProfileContent
          limit={itemsPerPage}
          slug={normalizedSlug}
          page={currentPage}
        />
      </Suspense>
    </PageWrapper>
  );
}