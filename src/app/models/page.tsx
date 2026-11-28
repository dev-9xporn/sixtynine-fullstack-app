import type { Metadata } from "next";
import { ModelsGridContent } from "@/components/models/ModelsGridContent";
import { PageWrapper } from "@/components/common/PageWrapper";
import { PAGINATION_CONFIG } from "@/constants/paginationConfig";
import { SITE_CONFIG } from "@/constants/siteConfig";
import { getGridModels } from "@/services/model.service";
import { constructMetadata } from "@/utils/seo";

interface ModelsPageProps {
  searchParams: Promise<{
    letter?: string;
    page?: string;
    gender?: string;
  }>;
}

/**
 * Generates dynamic SEO metadata and canonical URLs for filtered and paginated
 * `/models` directory views.
 */
export async function generateMetadata({
  searchParams,
}: ModelsPageProps): Promise<Metadata> {
  const resolvedParams = await searchParams;
  const selectedLetter = (resolvedParams.letter || "ALL").trim().toUpperCase();
  const currentPage = Math.max(1, Math.floor(Number(resolvedParams.page) || 1));
  const selectedGender = (resolvedParams.gender || "").trim().toLowerCase();

  const query = new URLSearchParams();
  if (selectedGender && selectedGender !== "all") {
    query.set("gender", selectedGender);
  }
  if (selectedLetter && selectedLetter !== "ALL") {
    query.set("letter", selectedLetter);
  }
  if (currentPage > 1) {
    query.set("page", String(currentPage));
  }

  const queryString = query.toString();
  const canonicalPath = queryString ? `/models?${queryString}` : "/models";

  const titleParts: string[] = [];
  if (selectedGender === "male") titleParts.push("Male");
  if (selectedGender === "female") titleParts.push("Female");
  titleParts.push("Featured Adult Models & Exclusive Creators");
  if (selectedLetter && selectedLetter !== "ALL") {
    titleParts.push(`Starting with "${selectedLetter}"`);
  }
  if (currentPage > 1) {
    titleParts.push(`Page ${currentPage}`);
  }

  return constructMetadata({
    title: titleParts.join(" - "),
    description: `Explore top adult models, trending stars, and verified exclusive creators on ${SITE_CONFIG.name}. Browse full model profiles and stream their latest HD & 4K videos.`,
    path: canonicalPath,
  });
}

/**
 * Models Directory Page (Server Component)
 * Parses alphabetical, gender, and pagination query parameters and initiates
 * non-blocking model grid data fetching for React Suspense streaming.
 */
export default async function ModelsPage({ searchParams }: ModelsPageProps) {
  const resolvedParams = await searchParams;

  // Normalize query inputs so UI state and server cache keys remain consistent
  const selectedLetter = (resolvedParams.letter || "ALL").trim().toUpperCase();
  const currentPage = Math.max(1, Math.floor(Number(resolvedParams.page) || 1));
  const selectedGender = (resolvedParams.gender || "").trim().toLowerCase();

  const itemsPerPage = PAGINATION_CONFIG.MODELS_GRID_LIMIT;

  // Initiate paginated models query without awaiting so Suspense streams immediately
  const modelsPromise = getGridModels({
    limit: itemsPerPage,
    page: currentPage,
    letter: selectedLetter,
    gender: selectedGender || undefined,
    sortBy: "createdAt",
  });

  return (
    <PageWrapper>
      <ModelsGridContent
        modelsPromise={modelsPromise}
        selectedLetter={selectedLetter}
        selectedGender={selectedGender}
        currentPage={currentPage}
      />
    </PageWrapper>
  );
}
