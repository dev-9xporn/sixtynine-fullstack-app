"use client";

import Link from "next/link";
import { formatCompactNumber } from "@/utils/formatNumber";
import type { ICategoryBase } from "@/types/category.types";

/**
 * Compact directory pill linking to a category's video archive with its video count badge.
 */
export function CategoryListItem({
  id,
  name,
  slug,
  videoCount,
}: ICategoryBase) {
  const categoryId = id || slug;

  return (
    <Link
      href={`/videos/category/${encodeURIComponent(slug)}`}
      title={name}
      className="group flex items-center justify-between gap-2 rounded-2xl border border-border/80 bg-card/60 p-3 shadow-2xs backdrop-blur-md transition-all hover:border-primary/50 hover:bg-muted/80 hover:shadow-sm dark:bg-card/40"
      data-category-item-id={categoryId}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="h-2 w-2 shrink-0 rounded-full bg-primary/60 shadow-xs shadow-primary/20 transition-colors group-hover:bg-primary" />
        <span className="truncate text-xs font-semibold text-foreground/90 transition-colors group-hover:text-primary sm:text-sm">
          {name}
        </span>
      </div>
      <span className="shrink-0 rounded-lg border border-border/50 bg-muted/80 px-2 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors group-hover:border-primary/20">
        {formatCompactNumber(videoCount)}
      </span>
    </Link>
  );
}
