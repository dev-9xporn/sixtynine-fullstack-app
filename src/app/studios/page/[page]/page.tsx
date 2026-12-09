import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { StudioGridContent } from "@/components/studios/StudioGridContent";
import { PageWrapper } from "@/components/common/PageWrapper";
import { PAGINATION_CONFIG } from "@/constants/paginationConfig";
import { SITE_CONFIG } from "@/constants/siteConfig";
import { getGridStudios } from "@/services/studio.service";
import { constructMetadata } from "@/utils/seo";

export const revalidate = 60;

interface StudiosPaginatedPageProps {
  params: Promise<{ page: string }>;
}

export async function generateMetadata({
  params,
}: StudiosPaginatedPageProps): Promise<Metadata> {
  const { page } = await params;
  const currentPage = Math.max(1, Math.floor(Number(page) || 1));

  return constructMetadata({
    title: `Top Adult Studios & Production Channels - Page ${currentPage}`,
    description: `Browse page ${currentPage} of official adult studios and channels on ${SITE_CONFIG.name}.`,
    path: `/studios/page/${currentPage}`,
    noIndex: true,
  });
}

export default async function StudiosPaginatedPage({
  params,
}: StudiosPaginatedPageProps) {
  const { page } = await params;
  const currentPage = Math.floor(Number(page));

  if (!Number.isFinite(currentPage) || currentPage < 1) {
    notFound();
  }

  if (currentPage === 1) {
    redirect("/studios");
  }

  const data = await getGridStudios({
    limit: PAGINATION_CONFIG.STUDIOS_GRID_LIMIT,
    page: currentPage,
    letter: "ALL",
  });

  return (
    <PageWrapper>
      <StudioGridContent initialData={data} selectedLetter="ALL" />
    </PageWrapper>
  );
}