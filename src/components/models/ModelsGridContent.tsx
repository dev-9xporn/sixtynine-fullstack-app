"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { ModelsGridSection } from "@/components/models/ModelsGridSection";
import { ModelDirectorySkeleton } from "@/components/skeletons/ModelDirectorySkeleton";
import type { GridPaginatedModelsResponse } from "@/types/model.types";

interface ModelsGridContentProps {
  modelsPromise: Promise<GridPaginatedModelsResponse>;
  selectedLetter: string;
  selectedGender: string;
  currentPage?: number;
}

/**
 * Client directory shell managing alphabetical filtering, gender filtering,
 * and URL pagination state for the models directory.
 */
export function ModelsGridContent({
  modelsPromise,
  selectedLetter,
  selectedGender,
  currentPage = 1,
}: ModelsGridContentProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Handle alphabetical filter selection
  const handleLetterSelect = (letter: string) => {
    const params = new URLSearchParams(searchParams.toString());
    const normalized = letter.trim().toUpperCase();

    if (normalized === "ALL") {
      params.delete("letter");
    } else {
      params.set("letter", normalized);
    }

    params.delete("page");
    const queryString = params.toString();
    router.push(queryString ? `${pathname}?${queryString}` : pathname, {
      scroll: false,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Handle gender filter selection (male / female / all)
  const handleGenderSelect = (gender: string) => {
    const params = new URLSearchParams(searchParams.toString());
    const normalized = gender.trim().toLowerCase();

    if (!normalized || normalized === "all") {
      params.delete("gender");
    } else {
      params.set("gender", normalized);
    }

    params.delete("page");
    const queryString = params.toString();
    router.push(queryString ? `${pathname}?${queryString}` : pathname, {
      scroll: false,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Handle pagination page change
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
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="space-y-8">
      <Suspense
        // Key includes gender, letter, and page so any filter or page change triggers the skeleton loader
        key={`models-${selectedGender || "all"}-${selectedLetter}-${currentPage}`}
        fallback={
          <ModelDirectorySkeleton
            showGenderFilter
            showAlphabetFilter
            count={12}
          />
        }
      >
        <ModelsGridSection
          modelsPromise={modelsPromise}
          selectedLetter={selectedLetter}
          selectedGender={selectedGender}
          onLetterSelect={handleLetterSelect}
          onGenderSelect={handleGenderSelect}
          onPageChange={handlePageChange}
        />
      </Suspense>
    </div>
  );
}