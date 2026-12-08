import type { Metadata } from "next";
import { ModelsGridContent } from "@/components/models/ModelsGridContent";
import { PageWrapper } from "@/components/common/PageWrapper";
import { PAGINATION_CONFIG } from "@/constants/paginationConfig";
import { SITE_CONFIG } from "@/constants/siteConfig";
import { getGridModels } from "@/services/model.service";
import { constructMetadata } from "@/utils/seo";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  return constructMetadata({
    title: "Featured Adult Models & Exclusive Creators",
    description: `Explore top adult models, trending stars, and verified exclusive creators on ${SITE_CONFIG.name}. Browse full model profiles and stream their latest HD & 4K videos.`,
    path: "/models",
  });
}

export default async function ModelsPage() {
  const modelsPromise = getGridModels({
    limit: PAGINATION_CONFIG.MODELS_GRID_LIMIT,
    page: 1,
    letter: "ALL",
    sortBy: "createdAt",
  });

  return (
    <PageWrapper>
      <ModelsGridContent
        modelsPromise={modelsPromise}
        selectedLetter="ALL"
        selectedGender="all"
        currentPage={1}
      />
    </PageWrapper>
  );
}