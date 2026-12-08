"use client";

import { Suspense } from "react";
import { useRouter } from "next/navigation";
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
 * Encodes an alphabet filter character into a URL-safe route segment (maps "#" to "hash").
 */
function encodeLetterSlug(letter: string): string {
  const normalized = letter.trim().toUpperCase();
  if (normalized === "#") return "hash";
  return normalized.toLowerCase();
}

/**
 * Builds the canonical directory path (`/models`) for default filters on page 1,
 * or the parameterized `/models/browse/[gender]/[letter]/[page]` route otherwise.
 */
function buildModelsPath(gender: string, letter: string, page: number): string {
  const normGender = (gender || "all").trim().toLowerCase() || "all";
  const normLetter = (letter || "ALL").trim().toUpperCase() || "ALL";
  const safePage = Math.max(1, page);

  if (normGender === "all" && normLetter === "ALL" && safePage === 1) {
    return "/models";
  }

  return `/models/browse/${normGender}/${encodeLetterSlug(normLetter)}/${safePage}`;
}

/**
 * Client container managing filter/pagination navigation and Suspense streaming
 * for the models directory grid.
 */
export function ModelsGridContent({
  modelsPromise,
  selectedLetter,
  selectedGender,
  currentPage = 1,
}: ModelsGridContentProps) {
  const router = useRouter();

  // Default to "all" when selectedGender is empty so the "All" button stays active
  const activeGender = (selectedGender || "all").trim().toLowerCase() || "all";

  const handleLetterSelect = (letter: string) => {
    router.push(buildModelsPath(activeGender, letter, 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleGenderSelect = (gender: string) => {
    router.push(buildModelsPath(gender, selectedLetter, 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handlePageChange = (page: number) => {
    router.push(buildModelsPath(activeGender, selectedLetter, page));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="space-y-8">
      <Suspense
        key={`models-${activeGender}-${selectedLetter}-${currentPage}`}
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
          selectedGender={activeGender}
          onLetterSelect={handleLetterSelect}
          onGenderSelect={handleGenderSelect}
          onPageChange={handlePageChange}
        />
      </Suspense>
    </div>
  );
}