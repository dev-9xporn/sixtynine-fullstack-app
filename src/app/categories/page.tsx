import { CategoriesGridContent } from "@/components/categories/CategoriesGridContent";
import { PageWrapper } from "@/components/common/PageWrapper";
import { PAGINATION_CONFIG } from "@/constants/paginationConfig";
import {
  getCategories,
  getFeaturedOrTrendingCategories,
} from "@/services/category.service";

interface CategoriesPageProps {
  searchParams: Promise<{
    letter?: string;
    page?: string;
  }>;
}

/**
 * ============================================================================
 * CATEGORIES DIRECTORY PAGE (Server Component)
 * ============================================================================
 * - Handles server-side search params (alphabetical filter & pagination).
 * - Initiates parallel data-fetching promises for streaming via React Suspense.
 * ============================================================================
 */
export default async function CategoriesPage({
  searchParams,
}: CategoriesPageProps) {
  const resolvedParams = await searchParams;

  // Normalize and sanitize alphabetical filter so cache keys stay consistent
  const selectedLetter = (resolvedParams.letter || "ALL").trim().toUpperCase();

  // Clamp pagination to a safe positive integer (>= 1)
  const currentPage = Math.max(1, Math.floor(Number(resolvedParams.page) || 1));

  const itemsPerPage = PAGINATION_CONFIG.CATEGORIES_GRID_LIMIT;

  // Start popular and paginated category fetches in parallel without blocking render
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

  return (
    <PageWrapper>
      <CategoriesGridContent
        popularPromise={popularPromise}
        allCategoriesPromise={allCategoriesPromise}
        selectedLetter={selectedLetter}
        currentPage={currentPage}
      />
    </PageWrapper>
  );
}
