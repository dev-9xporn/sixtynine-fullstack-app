import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ModelsGridContent } from "@/components/models/ModelsGridContent";
import { PageWrapper } from "@/components/common/PageWrapper";
import { PAGINATION_CONFIG } from "@/constants/paginationConfig";
import { SITE_CONFIG } from "@/constants/siteConfig";
import { getGridModels } from "@/services/model.service";
import { constructMetadata } from "@/utils/seo";

interface ModelsPageProps {
  searchParams: Promise<{
    gender?: string;
    letter?: string;
    page?: string;
  }>;
}

const VALID_GENDERS = new Set(["all", "female", "male"]);
const VALID_LETTERS = new Set([
  "ALL",
  "#",
  ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ".split(""),
]);

export async function generateMetadata({
  searchParams,
}: ModelsPageProps): Promise<Metadata> {
  const params = await searchParams;
  const gender = (params.gender || "all").trim().toLowerCase();
  const letter = (params.letter || "ALL").trim().toUpperCase();
  const page = Math.max(1, Math.floor(Number(params.page) || 1));

  const isDefaultCanonical = gender === "all" && letter === "ALL" && page === 1;

  const titleParts: string[] = [];
  if (gender === "male") titleParts.push("Male");
  if (gender === "female") titleParts.push("Female");
  titleParts.push("Featured Adult Models & Exclusive Creators");
  if (letter !== "ALL" && VALID_LETTERS.has(letter)) {
    titleParts.push(`Starting with "${letter}"`);
  }
  if (page > 1) titleParts.push(`Page ${page}`);

  return constructMetadata({
    title: titleParts.join(" - "),
    description: `Explore top adult models, trending stars, and verified exclusive creators on ${SITE_CONFIG.name}. Browse full model profiles and stream their latest HD & 4K videos.`,
    path: "/models",
    noIndex: !isDefaultCanonical,
  });
}

export default async function ModelsPage({ searchParams }: ModelsPageProps) {
  const params = await searchParams;
  const rawGender = (params.gender || "all").trim().toLowerCase();
  const rawLetter = (params.letter || "ALL").trim().toUpperCase();
  const currentPage = Math.max(1, Math.floor(Number(params.page) || 1));

  const selectedGender = VALID_GENDERS.has(rawGender) ? rawGender : "all";
  const selectedLetter = VALID_LETTERS.has(rawLetter) ? rawLetter : "ALL";

  if (selectedGender === "all" && selectedLetter === "ALL" && currentPage > 1) {
    redirect(`/models/page/${currentPage}`);
  }

  const data = await getGridModels({
    limit: PAGINATION_CONFIG.MODELS_GRID_LIMIT,
    page: currentPage,
    letter: selectedLetter,
    gender: selectedGender === "all" ? undefined : selectedGender,
    sortBy: "createdAt",
  });

  return (
    <PageWrapper>
      <ModelsGridContent
        initialData={data}
        selectedLetter={selectedLetter}
        selectedGender={selectedGender}
      />
    </PageWrapper>
  );
}
