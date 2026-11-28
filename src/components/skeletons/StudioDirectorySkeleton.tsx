import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { MODEL_GRID_CLASS } from "@/constants/layout";

interface StudioDirectorySkeletonProps {
  /** Whether to display the A-Z alphabetical filter bar placeholder */
  showAlphabetFilter?: boolean;
  /** Number of 1:1 square studio logo cards to render */
  count?: number;
  className?: string;
}

/**
 * Loading skeleton for the `/studios` directory grid.
 * Uses `MODEL_GRID_CLASS` with `aspect-square` placeholders to match `StudioCard`.
 */
export function StudioDirectorySkeleton({
  showAlphabetFilter = true,
  count = 12,
  className,
}: StudioDirectorySkeletonProps) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading studios directory"
      className={cn("w-full space-y-5 sm:space-y-6", className)}
    >
      {/* 1. Directory Header Bar */}
      <Skeleton className="h-7 w-40 rounded-md border border-border/40 bg-muted/80" />

      {/* 2. Alphabetical Filter Scroller Bar (All, #, A-Z) */}
      {showAlphabetFilter && (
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

      {/* 3. Studio Square Logo Cards Grid (1:1 Aspect Ratio) */}
      <div className={cn(MODEL_GRID_CLASS)}>
        {Array.from({ length: count }).map((_, i) => (
          <Skeleton
            key={i}
            className="aspect-square w-full rounded-2xl border border-border/80 bg-card/70 shadow-xs"
          />
        ))}
      </div>
    </div>
  );
}
