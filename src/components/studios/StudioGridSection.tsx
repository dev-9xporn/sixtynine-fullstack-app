"use client";

import { use, useMemo } from "react";
import { PageHeader } from "../common/PageHeader";
import { StudioCard } from "../common/DirectoryCard";
import { CustomPagination } from "@/components/common/CustomPagination";
import { EmptyState } from "@/components/common/EmptyState";
import {
  CategoryRowScroller,
  CategoryItem,
} from "@/components/common/CategoryRowScroller";
import type { GridPaginatedStudiosResponse } from "@/types/studio.type";
import { cn } from "@/lib/utils";
import { MODEL_GRID_CLASS } from "@/constants/layout";

const ALPHABETS = [..."#ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("")];

interface StudioGridSectionProps {
  studiosPromise: Promise<GridPaginatedStudiosResponse>;
  selectedLetter: string;
  onLetterSelect: (letter: string) => void;
  onPageChange: (page: number) => void;
}

/**
 * Unwraps the paginated studios promise and renders the alphabetical filter bar,
 * responsive studio card grid, empty state fallback, and pagination controls.
 */
export function StudioGridSection({
  studiosPromise,
  selectedLetter,
  onLetterSelect,
  onPageChange,
}: StudioGridSectionProps) {
  // Unwrap the server promise on the client using React's use() hook
  const data = use(studiosPromise);
  const studios = data.studios ?? [];

  // Memoized alphabet filter items
  const alphabetItems: CategoryItem[] = useMemo(() => {
    const filtered = ALPHABETS.filter((l) => l.toUpperCase() !== "ALL");
    return [
      { id: "ALL", name: "All", slug: "ALL" },
      ...filtered.map((l) => ({ id: l, name: l, slug: l })),
    ];
  }, []);

  const filterTarget =
    selectedLetter.toUpperCase() !== "ALL" ? selectedLetter : "";

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title="All Studios"
        actions={
          <span className="text-xs text-muted-foreground">
            Filter alphabetically
          </span>
        }
      />

      {/* Alphabetical Row Scroller */}
      <CategoryRowScroller
        categories={alphabetItems}
        selectedCategorySlug={selectedLetter}
        onSelectCategory={onLetterSelect}
      />

      {/* Studios Grid or Empty State */}
      {studios.length > 0 ? (
        <div className={cn(MODEL_GRID_CLASS)}>
          {studios.map((studio, index) => {
            const studioId = studio.id || studio.slug;

            return (
              <StudioCard
                key={studioId}
                id={studio.id}
                name={studio.name}
                slug={studio.slug}
                logo={studio.logo || ""}
                videoCount={studio.videoCount}
                isFeatured={studio.isFeatured}
                isTrending={studio.isTrending}
                priority={index < 6}
              />
            );
          })}
        </div>
      ) : (
        <EmptyState
          title="No studios found"
          description={
            filterTarget
              ? `We couldn't find any studios matching letter "${filterTarget}".`
              : "No studios are available right now."
          }
          showAction
          actionLabel="Reset Filters"
          actionHref="/studios"
        />
      )}

      {/* Custom Pagination */}
      {studios.length > 0 && (
        <div className="pt-4">
          <CustomPagination
            currentPage={data.currentPage}
            totalPages={data.totalPages}
            totalItems={data.totalVideos}
            itemsPerPage={data.limit}
            onPageChange={onPageChange}
            maxVisiblePages={3}
          />
        </div>
      )}
    </div>
  );
}