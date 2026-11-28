"use client";

import React, {
  useRef,
  useState,
  useEffect,
  useMemo,
  useCallback,
} from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { CircleIconButton } from "@/components/ui/CircleIconButton";

export interface CategoryItem {
  id: string | number;
  name: string;
  slug: string;
}

interface CategoryRowScrollerProps {
  categories: CategoryItem[];
  selectedCategorySlug?: string;
  onSelectCategory: (slug: string) => void;
  showAllOption?: boolean;
}

/**
 * Horizontal scrollable pill bar for category or alphabetical filtering
 * with conditional left/right navigation arrows.
 */
export function CategoryRowScroller({
  categories = [],
  selectedCategorySlug = "all",
  onSelectCategory,
  showAllOption = true,
}: CategoryRowScrollerProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [showLeftArrow, setShowLeftArrow] = useState(false);
  const [showRightArrow, setShowRightArrow] = useState(false);

  // Prepend the "All" option when enabled and not already included
  const displayCategories = useMemo(() => {
    if (!showAllOption) return categories;

    const hasAll = categories.some(
      (c) => c.slug.trim().toLowerCase() === "all",
    );
    if (hasAll) return categories;

    return [{ id: "all", name: "All", slug: "all" }, ...categories];
  }, [categories, showAllOption]);

  const checkScrollPosition = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) return;

    const { scrollLeft, scrollWidth, clientWidth } = el;
    const nextLeft = scrollLeft > 5;
    const nextRight = scrollLeft + clientWidth < scrollWidth - 5;

    // Update arrow visibility state only when values change to prevent unnecessary re-renders
    setShowLeftArrow((prev) => (prev === nextLeft ? prev : nextLeft));
    setShowRightArrow((prev) => (prev === nextRight ? prev : nextRight));
  }, []);

  useEffect(() => {
    checkScrollPosition();
    window.addEventListener("resize", checkScrollPosition, { passive: true });
    return () => window.removeEventListener("resize", checkScrollPosition);
  }, [displayCategories, checkScrollPosition]);

  const scroll = (direction: "left" | "right") => {
    const el = scrollContainerRef.current;
    if (!el) return;

    const scrollAmount = el.clientWidth * 0.75;

    el.scrollBy({
      left: direction === "left" ? -scrollAmount : scrollAmount,
      behavior: "smooth",
    });

    setTimeout(checkScrollPosition, 300);
  };

  const isCategorySelected = (catSlug: string) => {
    if (!selectedCategorySlug) return false;
    return (
      catSlug.trim().toUpperCase() === selectedCategorySlug.trim().toUpperCase()
    );
  };

  return (
    <div className="group relative flex w-full items-center py-2">
      <CircleIconButton
        icon={ChevronLeft}
        onClick={() => scroll("left")}
        ariaLabel="Scroll left"
        isVisible={showLeftArrow}
        wrapperClassName="left-0 bg-linear-to-r from-background via-background/90 to-transparent pr-4 pl-1"
      />

      <div
        ref={scrollContainerRef}
        onScroll={checkScrollPosition}
        className="no-scrollbar relative flex w-full items-center gap-2 overflow-x-auto overscroll-x-contain scroll-smooth px-1"
        style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
      >
        {displayCategories.map((cat) => {
          const isSelected = isCategorySelected(cat.slug);

          return (
            <button
              key={cat.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelectCategory(cat.slug)}
              className={`shrink-0 cursor-pointer rounded-[8px] px-3.5 py-1.5 text-[13px] font-medium whitespace-nowrap transition-colors duration-200 sm:text-sm ${
                isSelected
                  ? "bg-foreground font-semibold text-background shadow-sm"
                  : "border border-border/40 bg-muted/60 text-foreground/80 hover:bg-muted hover:text-foreground"
              }`}
            >
              {cat.name}
            </button>
          );
        })}
      </div>

      <CircleIconButton
        icon={ChevronRight}
        onClick={() => scroll("right")}
        ariaLabel="Scroll right"
        isVisible={showRightArrow}
        wrapperClassName="right-0 bg-linear-to-l from-background via-background/90 to-transparent pl-4 pr-1"
      />
    </div>
  );
}