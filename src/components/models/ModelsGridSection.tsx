"use client";

import { use, useMemo } from "react";
import { PageHeader } from "../common/PageHeader";
import { Button } from "../ui/button";
import { ModelCard } from "../common/DirectoryCard";
import { CustomPagination } from "@/components/common/CustomPagination";
import { EmptyState } from "@/components/common/EmptyState";
import {
  CategoryRowScroller,
  CategoryItem,
} from "@/components/common/CategoryRowScroller";
import type { GridPaginatedModelsResponse } from "@/types/model.types";
import { cn } from "@/lib/utils";
import { MODEL_GRID_CLASS } from "@/constants/layout";

const ALPHABETS = [..."#ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("")];

interface ModelsGridSectionProps {
  modelsPromise: Promise<GridPaginatedModelsResponse>;
  selectedLetter: string;
  selectedGender: string;
  onLetterSelect: (letter: string) => void;
  onGenderSelect: (gender: string) => void;
  onPageChange: (page: number) => void;
}

/**
 * Unwraps the paginated models promise and renders gender/alphabet filters,
 * the responsive model card grid, empty state fallback, and pagination.
 */
export function ModelsGridSection({
  modelsPromise,
  selectedLetter,
  selectedGender,
  onLetterSelect,
  onGenderSelect,
  onPageChange,
}: ModelsGridSectionProps) {
  // Unwrap the server promise on the client using React's use() hook
  const data = use(modelsPromise);
  const models = data.models ?? [];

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

  const normalizedGender = (selectedGender || "all").trim().toLowerCase();
  const isAllGender = !normalizedGender || normalizedGender === "all";

  return (
    <div className="space-y-6">
      {/* Page Header with Gender Filter Controls */}
      <PageHeader
        title="Popular Models"
        actions={
          <div
            role="group"
            aria-label="Filter models by gender"
            className="flex items-center gap-2"
          >
            <Button
              type="button"
              size="sm"
              aria-pressed={isAllGender}
              variant={isAllGender ? "default" : "outline"}
              onClick={() => onGenderSelect("all")}
              className="h-8 cursor-pointer px-3 text-xs font-semibold"
            >
              All
            </Button>
            <Button
              type="button"
              size="sm"
              aria-pressed={normalizedGender === "male"}
              variant={normalizedGender === "male" ? "default" : "outline"}
              onClick={() => onGenderSelect("male")}
              className="h-8 cursor-pointer px-3 text-xs font-semibold"
            >
              Male
            </Button>
            <Button
              type="button"
              size="sm"
              aria-pressed={normalizedGender === "female"}
              variant={normalizedGender === "female" ? "default" : "outline"}
              onClick={() => onGenderSelect("female")}
              className="h-8 cursor-pointer px-3 text-xs font-semibold"
            >
              Female
            </Button>
          </div>
        }
      />

      {/* Alphabetical Row Scroller */}
      <CategoryRowScroller
        categories={alphabetItems}
        selectedCategorySlug={selectedLetter}
        onSelectCategory={onLetterSelect}
      />

      {/* Models Grid or Empty State */}
      {models.length > 0 ? (
        <div className={cn(MODEL_GRID_CLASS)}>
          {models.map((model, index) => {
            const modelId = model.id || model.slug;

            return (
              <ModelCard
                key={modelId}
                id={model.id}
                name={model.name}
                slug={model.slug}
                avatar={model.avatar || ""}
                videoCount={model.videoCount}
                isFeatured={model.isFeatured}
                isTrending={model.isTrending}
                aspectRatio="profile"
                priority={index < 6}
              />
            );
          })}
        </div>
      ) : (
        <EmptyState
          title="No models found"
          description={
            filterTarget
              ? `We couldn't find any models matching letter "${filterTarget}".`
              : "No models are available right now."
          }
          showAction
          actionLabel="Reset Filters"
          actionHref="/models"
        />
      )}

      {/* Custom Pagination */}
      {models.length > 0 && (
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
