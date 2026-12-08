import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { ModelsGridContent } from "@/components/models/ModelsGridContent";
import { PageWrapper } from "@/components/common/PageWrapper";
import { PAGINATION_CONFIG } from "@/constants/paginationConfig";
import { SITE_CONFIG } from "@/constants/siteConfig";
import { getGridModels } from "@/services/model.service";
import { constructMetadata } from "@/utils/seo";

export const revalidate = 60;

interface ModelsBrowsePageProps {
  params: Promise<{ gender: string; letter: string; page: string }>;
}

const VALID_GENDERS = new Set(["all", "female", "male"]);
const VALID_LETTERS = new Set([
  "ALL",
  "#",
  ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ".split(""),
]);

function parseLetterParam(rawLetter: string): string | null {
  const decoded = decodeURIComponent(rawLetter || "").trim().toUpperCase();
  const normalized = decoded === "HASH" ? "#" : decoded;
  return VALID_LETTERS.has(normalized) ? normalized : null;
}

export function generateStaticParams() {
  return [
    { gender: "all", letter: "all", page: "2" },
    { gender: "female", letter: "all", page: "1" },
    { gender: "male", letter: "all", page: "1" },
  ];
}

export async function generateMetadata({
  params,
}: ModelsBrowsePageProps): Promise<Metadata> {
  const { gender, letter, page } = await params;
  const normGender = decodeURIComponent(gender || "").trim().toLowerCase();
  const parsedLetter = parseLetterParam(letter);
  const currentPage = Math.max(1, Math.floor(Number(page) || 1));

  if (!VALID_GENDERS.has(normGender) || !parsedLetter) {
    return constructMetadata({
      title: "Page Not Found",
      description: `The requested models directory page could not be found on ${SITE_CONFIG.name}.`,
      path: "/models",
      noIndex: true,
    });
  }

  const titleParts: string[] = [];
  if (normGender === "male") titleParts.push("Male");
  if (normGender === "female") titleParts.push("Female");
  titleParts.push("Adult Models & Exclusive Creators");
  if (parsedLetter !== "ALL") titleParts.push(`Starting with "${parsedLetter}"`);
  titleParts.push(`Page ${currentPage}`);

  return constructMetadata({
    title: titleParts.join(" - "),
    description: `Explore top adult models and verified creators on ${SITE_CONFIG.name}.`,
    path: `/models/browse/${normGender}/${letter.toLowerCase()}/${currentPage}`,
    noIndex: true,
  });
}

export default async function ModelsBrowsePage({
  params,
}: ModelsBrowsePageProps) {
  const { gender, letter, page } = await params;
  const normGender = decodeURIComponent(gender || "").trim().toLowerCase();
  const parsedLetter = parseLetterParam(letter);
  const currentPage = Math.floor(Number(page));

  if (
    !VALID_GENDERS.has(normGender) ||
    !parsedLetter ||
    !Number.isFinite(currentPage) ||
    currentPage < 1
  ) {
    notFound();
  }

  if (normGender === "all" && parsedLetter === "ALL" && currentPage === 1) {
    redirect("/models");
  }

  const modelsPromise = getGridModels({
    limit: PAGINATION_CONFIG.MODELS_GRID_LIMIT,
    page: currentPage,
    letter: parsedLetter,
    gender: normGender === "all" ? undefined : normGender,
    sortBy: "createdAt",
  });

  return (
    <PageWrapper>
      <ModelsGridContent
        modelsPromise={modelsPromise}
        selectedLetter={parsedLetter}
        selectedGender={normGender}
        currentPage={currentPage}
      />
    </PageWrapper>
  );
}