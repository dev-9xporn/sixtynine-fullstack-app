import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { VIDEO_GRID_CLASS } from "@/constants/layout";

interface VideoGridSkeletonProps {
  /** Whether to display a section heading placeholder above the grid */
  showTitle?: boolean;
  /** Tailwind width utility for the section heading placeholder */
  titleWidth?: string;
  /** Whether to display the sticky category filter bar placeholder */
  showCategoryRow?: boolean;
  /** Number of 16:9 video cards to render */
  count?: number;
  className?: string;
}

/**
 * Loading skeleton for paginated video grids and homepage feeds.
 * Aligns with `VIDEO_GRID_CLASS` and sticky category scroller spacing to eliminate CLS.
 */
export function VideoGridSkeleton({
  showTitle = false,
  titleWidth = "w-44",
  showCategoryRow = true,
  count = 8,
  className,
}: VideoGridSkeletonProps) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading videos"
      className={cn(
        "w-full min-w-0 pb-2 sm:pb-3",
        showCategoryRow
          ? "-mt-2 space-y-3 pt-0 sm:-mt-3 sm:space-y-4 sm:pt-0"
          : "space-y-4 py-2 sm:space-y-5 sm:py-3",
        className,
      )}
    >
      {/* Optional Section Header Title */}
      {showTitle && (
        <Skeleton
          className={cn(
            "h-7 rounded-md border border-border/40 bg-muted/80",
            titleWidth,
          )}
        />
      )}

      {/* Sticky Category Row Scroller Placeholder */}
      {showCategoryRow && (
        <div className="sticky top-16 z-40 -mx-2 border-b border-border/40 bg-background/95 px-2 py-2 backdrop-blur-md sm:-mx-4 sm:px-4">
          <div className="relative flex w-full items-center">
            <div className="no-scrollbar flex w-full items-center gap-2 overflow-x-auto">
              {Array.from({ length: 10 }).map((_, idx) => (
                <Skeleton
                  key={idx}
                  className={cn(
                    "h-8 shrink-0 rounded-[8px] sm:h-9",
                    idx === 0
                      ? "w-14 bg-foreground/20"
                      : idx % 2 === 0
                        ? "w-24 border border-border/40 bg-muted/60"
                        : "w-20 border border-border/40 bg-muted/60",
                  )}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 16:9 Video Cards Grid Layout */}
      <div className={cn(VIDEO_GRID_CLASS, "pt-1")}>
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className="flex w-full flex-col space-y-2.5">
            <Skeleton className="aspect-video w-full rounded-xl border border-border/80 bg-card/70 shadow-xs" />
            <div className="space-y-1.5 px-0.5">
              <Skeleton className="h-4 w-5/6 rounded-md bg-muted/80" />
              <Skeleton className="h-3 w-1/2 rounded-md bg-muted/50" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
