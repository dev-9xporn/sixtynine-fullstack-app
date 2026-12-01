"use client";

import React, { use, useMemo } from "react";
import { CategoryListItem } from "./CategoryListItem";
import { CustomPagination } from "@/components/common/CustomPagination";
import { PageHeader } from "../common/PageHeader";
import {
  CategoryRowScroller,
  CategoryItem,
} from "@/components/common/CategoryRowScroller";
import { EmptyState } from "@/components/common/EmptyState";
import type { CategoriesPaginated } from "@/types/category.types";

const ALPHABETS = [..."#ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("")];

/**
 * ============================================================================
 * 📂 ALL CATEGORIES SECTION (Client Component)
 * ============================================================================
 * - Directly unwraps `allCategoriesPromise` using React's `use()` hook.
 * - Handles alphabetical filtering UI, category listing grid, empty states,
 *   and pagination controls.
 * ============================================================================
 */
interface AllCategoriesSectionProps {
  allCategoriesPromise: Promise<CategoriesPaginated>;
  selectedLetter: string;
  onLetterSelect: (letter: string) => void;
  onPageChange: (page: number) => void;
}

export function AllCategoriesSection({
  allCategoriesPromise,
  selectedLetter,
  onLetterSelect,
  onPageChange,
}: AllCategoriesSectionProps) {
  // 1. Unwrap the data promise directly on the client side
  const data = use(allCategoriesPromise);
  const categories = data.categories ?? [];

  // 2. Memoized alphabet scroller items generator
  const alphabetCategoryItems: CategoryItem[] = useMemo(() => {
    const filteredAlphabets = ALPHABETS.filter(
      (letter) => letter.toUpperCase() !== "ALL",
    );

    return [
      { id: "ALL", name: "All", slug: "ALL" },
      ...filteredAlphabets.map((letter) => ({
        id: letter,
        name: letter,
        slug: letter,
      })),
    ];
  }, []);

  // Determine active filter target text for empty state messaging
  const filterTarget =
    selectedLetter.toUpperCase() !== "ALL" ? selectedLetter : "";

  return (
    <section className="space-y-5">
      {/* ----------------- PAGE HEADER ----------------- */}
      <PageHeader
        title="All Categories"
        as="h2"
        actions={
          <span className="text-xs text-muted-foreground">
            Filter alphabetically
          </span>
        }
      />

      {/* ----------------- ALPHABET ROW SCROLLER ----------------- */}
      <CategoryRowScroller
        categories={alphabetCategoryItems}
        selectedCategorySlug={selectedLetter}
        onSelectCategory={onLetterSelect}
      />

      {/* ----------------- CATEGORIES GRID OR EMPTY STATE ----------------- */}
      <div className="min-h-75">
        {categories.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 2xl:grid-cols-6 gap-2.5 pt-1">
            {categories.map((cat) => (
              <CategoryListItem
                key={cat.id || cat.slug}
                id={cat.id}
                name={cat.name}
                slug={cat.slug}
                videoCount={cat.videoCount}
              />
            ))}
          </div>
        ) : (
          /* Reusable empty state widget with filter reset action */
          <EmptyState
            title="No categories found"
            description={
              filterTarget
                ? `We couldn't find any categories matching "${filterTarget}". Try searching for something else or reset your filters.`
                : "No categories are available right now. Please check back later."
            }
            showAction={true}
            actionLabel="Reset Filters"
            actionHref="/categories"
          />
        )}
      </div>

      {/* ----------------- CUSTOM PAGINATION ----------------- */}
      {categories.length > 0 && (
        <div className="pt-4">
          <CustomPagination
            currentPage={data.currentPage}
            totalPages={data.totalPages}
            totalItems={data.totalItems}
            itemsPerPage={data.itemsPerPage}
            onPageChange={onPageChange}
            maxVisiblePages={3}
          />
        </div>
      )}
    </section>
  );
}
