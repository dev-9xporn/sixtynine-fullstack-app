import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { PageWrapper } from "@/components/common/PageWrapper";
import { ModelProfileContent } from "@/components/models/ModelProfileContent";
import { ModelProfileSkeleton } from "@/components/skeletons/ModelProfileSkeleton";
import { PAGINATION_CONFIG } from "@/constants/paginationConfig";
import { SITE_CONFIG } from "@/constants/siteConfig";
import { getModelHeaderBySlug } from "@/services/model.service";
import { constructMetadata } from "@/utils/seo";

export const revalidate = 60;

interface ModelPaginatedPageProps {
  params: Promise<{ slug: string; page: string }>;
}

const itemsPerPage = PAGINATION_CONFIG.MODELS_GRID_VIDEO_LIMIT;

export async function generateMetadata({
  params,
}: ModelPaginatedPageProps): Promise<Metadata> {
  const { slug, page } = await params;
  const normalizedSlug = decodeURIComponent(slug || "").trim().toLowerCase();
  const currentPage = Math.max(1, Math.floor(Number(page) || 1));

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
    title: `${baseTitle} - Page ${currentPage}`,
    description:
      modelHeader.seo?.metaDescription ||
      `Watch exclusive HD & 4K videos featuring ${modelHeader.name} on ${SITE_CONFIG.name} - Page ${currentPage}.`,
    path: `/models/${modelHeader.slug}/page/${currentPage}`,
    noIndex: true,
  });
}

export default async function ModelPaginatedPage({
  params,
}: ModelPaginatedPageProps) {
  const { slug, page } = await params;
  const normalizedSlug = decodeURIComponent(slug || "").trim().toLowerCase();
  const currentPage = Math.floor(Number(page));

  if (!Number.isFinite(currentPage) || currentPage < 1) {
    notFound();
  }

  if (currentPage === 1) {
    redirect(`/models/${encodeURIComponent(normalizedSlug)}`);
  }

  return (
    <PageWrapper className="space-y-6 sm:space-y-8">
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