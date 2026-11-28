"use client";

import { Suspense, useRef } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { PopularCategoriesSection } from "@/components/categories/PopularCategoriesSection";
import { AllCategoriesSection } from "@/components/categories/AllCategoriesSection";
import { CategoryDirectorySkeleton } from "@/components/skeletons/CategoryDirectorySkeleton";
import type {
  CategoriesPaginated,
  IFeaturedCategory,
} from "@/types/category.types";

interface CategoriesGridContentProps {
  popularPromise: Promise<IFeaturedCategory[]>;
  allCategoriesPromise: Promise<CategoriesPaginated>;
  selectedLetter: string;
  currentPage?: number;
}

/**
 * Client directory shell managing alphabetical filtering, pagination URL state,
 * and viewport-safe scroll positioning.
 */
export function CategoriesGridContent({
  popularPromise,
  allCategoriesPromise,
  selectedLetter,
  currentPage = 1,
}: CategoriesGridContentProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Tracks the top boundary of the All Categories section when Popular Categories is visible
  const allCategoriesRef = useRef<HTMLDivElement>(null);

  const scrollToViewportTarget = (targetLetter: string) => {
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const behavior: ScrollBehavior = prefersReducedMotion ? "auto" : "smooth";

    // When a specific letter is active, PopularCategoriesSection collapses and
    // All Categories moves to the top of the page—scroll to top to avoid footer overscroll.
    if (targetLetter !== "ALL" || !allCategoriesRef.current) {
      window.scrollTo({ top: 0, behavior });
      return;
    }

    // When viewing "ALL", align smoothly below the sticky navbar (80px offset)
    const yOffset = -80;
    const element = allCategoriesRef.current;
    const y = element.getBoundingClientRect().top + window.scrollY + yOffset;

    window.scrollTo({
      top: Math.max(0, y),
      behavior,
    });
  };

  const handleLetterSelect = (letter: string) => {
    const params = new URLSearchParams(searchParams.toString());
    const normalized = letter.trim().toUpperCase();

    if (normalized === "ALL") {
      params.delete("letter");
    } else {
      params.set("letter", normalized);
    }

    // Reset pagination to page 1 when changing the alphabetical filter
    params.delete("page");

    const queryString = params.toString();
    router.push(queryString ? `${pathname}?${queryString}` : pathname, {
      scroll: false,
    });

    scrollToViewportTarget(normalized);
  };

  const handlePageChange = (page: number) => {
    const params = new URLSearchParams(searchParams.toString());

    if (page <= 1) {
      params.delete("page");
    } else {
      params.set("page", page.toString());
    }

    const queryString = params.toString();
    router.push(queryString ? `${pathname}?${queryString}` : pathname, {
      scroll: false,
    });

    scrollToViewportTarget(selectedLetter);
  };

  return (
    <div className="space-y-8" data-current-page={currentPage}>
      {/* Popular & Trending Categories (renders only when selectedLetter === "ALL") */}
      <Suspense
        fallback={
          <CategoryDirectorySkeleton
            titleWidth="w-40"
            count={6}
            variant="popular"
          />
        }
      >
        <PopularCategoriesSection
          popularPromise={popularPromise}
          selectedLetter={selectedLetter}
        />
      </Suspense>

      {/* All Categories Directory */}
      <div ref={allCategoriesRef} className="min-h-[60vh]">
        <Suspense
          key={`${selectedLetter}-page-${currentPage}`}
          fallback={
            <CategoryDirectorySkeleton
              titleWidth="w-32"
              count={18}
              variant="all"
            />
          }
        >
          <AllCategoriesSection
            allCategoriesPromise={allCategoriesPromise}
            selectedLetter={selectedLetter}
            onLetterSelect={handleLetterSelect}
            onPageChange={handlePageChange}
          />
        </Suspense>
      </div>
    </div>
  );
}