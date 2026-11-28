"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { StudioGridSection } from "@/components/studios/StudioGridSection";
import { StudioDirectorySkeleton } from "@/components/skeletons/StudioDirectorySkeleton";
import type { GridPaginatedStudiosResponse } from "@/types/studio.type";

interface StudioGridContentProps {
  studiosPromise: Promise<GridPaginatedStudiosResponse>;
  selectedLetter: string;
  currentPage?: number;
}

/**
 * Client directory shell managing alphabetical filtering and URL pagination state
 * for the studios directory.
 */
export function StudioGridContent({
  studiosPromise,
  selectedLetter,
  currentPage = 1,
}: StudioGridContentProps) {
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
        // Key includes letter and page so any filter or page change triggers the skeleton loader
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
