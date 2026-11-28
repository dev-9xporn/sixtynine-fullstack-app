import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface CategoryDirectorySkeletonProps {
  /** Layout variant matching either popular 16:9 cards or compact directory pills */
  variant?: "popular" | "all";
  /** Number of placeholder cards to render */
  count?: number;
  /** Tailwind width utility for the section heading placeholder */
  titleWidth?: string;
  className?: string;
}

/**
 * Loading skeleton for the categories directory page.
 * Mirrors the exact grid proportions of both popular (16:9) and all-categories (pill) sections
 * to prevent Cumulative Layout Shift (CLS) during Suspense streaming.
 */
export function CategoryDirectorySkeleton({
  variant = "popular",
  count = 6,
  titleWidth = "w-40",
  className,
}: CategoryDirectorySkeletonProps) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading categories"
      className={cn("w-full space-y-4 sm:space-y-5", className)}
    >
      {/* 1. Section Header Title */}
      <Skeleton
        className={cn(
          "h-7 rounded-md border border-border/40 bg-muted/80",
          titleWidth,
        )}
      />

      {/* 2. Alphabetical Filter Scroller Bar (Rendered only for 'all' directory variant) */}
      {variant === "all" && (
        <div className="flex items-center gap-1.5 overflow-hidden py-1">
          {Array.from({ length: 28 }).map((_, idx) => (
            <Skeleton
              key={idx}
              className={cn(
                "h-7 shrink-0 rounded-lg border border-border/30 bg-muted/60",
                idx === 0 ? "w-10 bg-muted/80" : "w-7",
              )}
            />
          ))}
        </div>
      )}

      {/* 3. Directory Cards Grid */}
      {variant === "popular" ? (
        /* Popular Categories Grid (16:9 Aspect Ratio) */
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5 2xl:grid-cols-6">
          {Array.from({ length: count }).map((_, i) => (
            <Skeleton
              key={i}
              className="aspect-video w-full rounded-xl border border-border/80 bg-card/70 shadow-xs"
            />
          ))}
        </div>
      ) : (
        /* All Categories Pill Cards Grid (Compact Row Height) */
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 md:grid-cols-4 lg:grid-cols-5 2xl:grid-cols-6">
          {Array.from({ length: count }).map((_, i) => (
            <Skeleton
              key={i}
              className="h-12 w-full rounded-2xl border border-border/80 bg-card/70 shadow-2xs"
            />
          ))}
        </div>
      )}
    </div>
  );
}
