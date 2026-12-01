"use client";

import React, { use } from "react";
import { TrendingUp } from "lucide-react";
import { CategoryCard } from "@/components/common/DirectoryCard";
import { PageHeader } from "../common/PageHeader";
import type { IFeaturedCategory } from "@/types/category.types";

/**
 * ============================================================================
 * 📂 POPULAR & TRENDING CATEGORIES SECTION (Client Component)
 * ============================================================================
 * - Unwraps the `popularPromise` directly using React's `use()` hook.
 * - Conditionally renders only when the letter filter is set to "ALL".
 * ============================================================================
 */
interface PopularCategoriesSectionProps {
  popularPromise: Promise<IFeaturedCategory[]>;
  selectedLetter: string;
}

export function PopularCategoriesSection({
  popularPromise,
  selectedLetter,
}: PopularCategoriesSectionProps) {
  // 1. Unwrap the incoming promise directly on the client
  const categories = use(popularPromise);

  // 2. Determine visibility (Only show when selected letter is "ALL")
  const isVisible = selectedLetter.toUpperCase() === "ALL";

  // Hide section if condition doesn't match or no categories exist
  if (!isVisible || !categories || categories.length === 0) return null;

  return (
    <section className="space-y-4">
      {/* ----------------- SECTION HEADER ----------------- */}
      <PageHeader
        title="Popular & Trending"
        as="h2"
        actions={
          <span className="text-xs text-muted-foreground flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5 text-emerald-500" /> High
            Activity
          </span>
        }
      />

      {/* ----------------- CATEGORIES GRID CONTAINER ----------------- */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 2xl:grid-cols-6 gap-3 sm:gap-4">
        {categories.map((cat, index) => {
          const categoryId = cat.id || cat.slug;

          return (
            <CategoryCard
              key={categoryId}
              id={cat.id}
              name={cat.name}
              slug={cat.slug}
              imageUrl={cat.imageUrl}
              videoCount={cat.videoCount}
              priority={index < 4}
            />
          );
        })}
      </div>
    </section>
  );
}
