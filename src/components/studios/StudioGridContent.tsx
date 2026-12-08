"use client";

import { Suspense } from "react";
import { useRouter } from "next/navigation";
import { StudioGridSection } from "@/components/studios/StudioGridSection";
import { StudioDirectorySkeleton } from "@/components/skeletons/StudioDirectorySkeleton";
import type { GridPaginatedStudiosResponse } from "@/types/studio.type";

interface StudioGridContentProps {
  studiosPromise: Promise<GridPaginatedStudiosResponse>;
  selectedLetter: string;
  currentPage?: number;
}

function encodeLetterSlug(letter: string): string {
  const normalized = letter.trim().toUpperCase();
  if (normalized === "#") return "hash";
  return normalized.toLowerCase();
}

/**
 * Client directory shell managing alphabetical filtering and clean path pagination
 * for the studios directory (100% ISR compatible, zero searchParams).
 */
export function StudioGridContent({
  studiosPromise,
  selectedLetter,
  currentPage = 1,
}: StudioGridContentProps) {
  const router = useRouter();

  // Handle alphabetical filter selection
  const handleLetterSelect = (letter: string) => {
    const normalized = letter.trim().toUpperCase();

    if (normalized === "ALL") {
      router.push("/studios");
    } else {
      router.push(`/studios/browse/${encodeLetterSlug(normalized)}/1`);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Handle pagination page change
  const handlePageChange = (page: number) => {
    const normalized = selectedLetter.trim().toUpperCase();

    if (normalized === "ALL" && page <= 1) {
      router.push("/studios");
    } else {
      router.push(`/studios/browse/${encodeLetterSlug(normalized)}/${Math.max(1, page)}`);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="space-y-8">
      <Suspense
        key={`studios-${selectedLetter}-${currentPage}`}
        fallback={<StudioDirectorySkeleton showAlphabetFilter count={12} />}
      >
        <StudioGridSection
          studiosPromise={studiosPromise}
          selectedLetter={selectedLetter}
          onLetterSelect={handleLetterSelect}
          onPageChange={handlePageChange}
        />
      </Suspense>
    </div>
  );
}