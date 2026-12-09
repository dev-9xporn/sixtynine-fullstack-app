import type { Metadata } from "next";
import { Suspense } from "react";
import { CategoriesGridContent } from "@/components/categories/CategoriesGridContent";
import { PageWrapper } from "@/components/common/PageWrapper";
import { PAGINATION_CONFIG } from "@/constants/paginationConfig";
import { SITE_CONFIG } from "@/constants/siteConfig";
import {
  getCategories,
  getFeaturedOrTrendingCategories,
} from "@/services/category.service";
import { constructMetadata } from "@/utils/seo";

interface CategoriesPageProps {
  searchParams: Promise<{
    letter?: string;
    page?: string;
  }>;
}

export async function generateMetadata({
  searchParams,
}: CategoriesPageProps): Promise<Metadata> {
  const resolvedParams = await searchParams;
  const letter = (resolvedParams.letter || "ALL").trim().toUpperCase();
  const page = Math.max(1, Math.floor(Number(resolvedParams.page) || 1));

  const isDefaultCanonical = letter === "ALL" && page === 1;

  const title =
    letter === "ALL"
      ? `All Porn Categories & Adult Niches${page > 1 ? ` - Page ${page}` : ""}`
      : `Categories Starting With "${letter}"${page > 1 ? ` - Page ${page}` : ""}`;

  return constructMetadata({
    title,
    description: `Browse all adult video categories, popular tags, and HD & 4K niches on ${SITE_CONFIG.name}.`,
    path: "/categories",
    noIndex: !isDefaultCanonical,
  });
}

export default async function CategoriesPage({
  searchParams,
}: CategoriesPageProps) {
  const resolvedParams = await searchParams;

  const selectedLetter = (resolvedParams.letter || "ALL").trim().toUpperCase();
  const currentPage = Math.max(1, Math.floor(Number(resolvedParams.page) || 1));
  const itemsPerPage = PAGINATION_CONFIG.CATEGORIES_GRID_LIMIT;

  const popularPromise = getFeaturedOrTrendingCategories({
    limit: PAGINATION_CONFIG.POPULAR_CATEGORIES_LIMIT,
    type: "all",
    sortBy: "videoCount",
  });

  const allCategoriesPromise = getCategories({
    limit: itemsPerPage,
    page: currentPage,
    letter: selectedLetter,
  });

  const pageH1 =
    selectedLetter === "ALL"
      ? "Explore All Porn Categories & Niches"
      : selectedLetter === "#"
        ? "Numeric & Symbol Categories - HD & 4K Videos"
        : `Categories Starting With ${selectedLetter} - HD & 4K Videos`;

  return (
    <PageWrapper>
      <h1 className="sr-only">{pageH1}</h1>

      <Suspense
        key={`${selectedLetter}-page-${currentPage}`}
        fallback={
          <div className="min-h-[60vh] animate-pulse rounded-xl bg-muted/30" />
        }
      >
        <CategoriesGridContent
          popularPromise={popularPromise}
          allCategoriesPromise={allCategoriesPromise}
          selectedLetter={selectedLetter}
          currentPage={currentPage}
        />
      </Suspense>
    </PageWrapper>
  );
}