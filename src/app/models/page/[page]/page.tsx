import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { ModelsGridContent } from "@/components/models/ModelsGridContent";
import { PageWrapper } from "@/components/common/PageWrapper";
import { PAGINATION_CONFIG } from "@/constants/paginationConfig";
import { SITE_CONFIG } from "@/constants/siteConfig";
import { getGridModels } from "@/services/model.service";
import { constructMetadata } from "@/utils/seo";

export const revalidate = 60;

interface ModelsPaginatedPageProps {
  params: Promise<{ page: string }>;
}

export async function generateMetadata({
  params,
}: ModelsPaginatedPageProps): Promise<Metadata> {
  const { page } = await params;
  const currentPage = Math.floor(Number(page));

  if (!Number.isFinite(currentPage) || currentPage < 2) {
    return constructMetadata({
      title: "Page Not Found",
      description: `The requested page could not be found on ${SITE_CONFIG.name}.`,
      path: "/models",
      noIndex: true,
    });
  }

  return constructMetadata({
    title: `Featured Adult Models & Creators - Page ${currentPage}`,
    description: `Browse page ${currentPage} of verified adult models and creators on ${SITE_CONFIG.name}.`,
    path: `/models/page/${currentPage}`,
    noIndex: true,
  });
}

export default async function ModelsPaginatedPage({
  params,
}: ModelsPaginatedPageProps) {
  const { page } = await params;
  const currentPage = Math.floor(Number(page));

  if (!Number.isFinite(currentPage) || currentPage < 1) {
    notFound();
  }

  if (currentPage === 1) {
    redirect("/models");
  }

  const data = await getGridModels({
    limit: PAGINATION_CONFIG.MODELS_GRID_LIMIT,
    page: currentPage,
    letter: "ALL",
    sortBy: "createdAt",
  });

  return (
    <PageWrapper>
      <ModelsGridContent
        initialData={data}
        selectedLetter="ALL"
        selectedGender="all"
      />
    </PageWrapper>
  );
}
