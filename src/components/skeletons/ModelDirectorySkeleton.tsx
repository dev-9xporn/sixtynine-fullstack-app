import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { MODEL_GRID_CLASS } from "@/constants/layout";

interface ModelDirectorySkeletonProps {
  /** Whether to display gender toggle pill placeholders in the header */
  showGenderFilter?: boolean;
  /** Whether to display the A-Z alphabetical filter bar placeholder */
  showAlphabetFilter?: boolean;
  /** Number of 2:3 performer poster cards to render */
  count?: number;
  className?: string;
}

/**
 * Loading skeleton for the `/models` directory grid.
 * Uses `MODEL_GRID_CLASS` and `aspect-2/3` placeholders to match the live performer cards.
 */
export function ModelDirectorySkeleton({
  showGenderFilter = true,
  showAlphabetFilter = true,
  count = 12,
  className,
}: ModelDirectorySkeletonProps) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading models directory"
      className={cn("w-full space-y-5 sm:space-y-6", className)}
    >
      {/* 1. Header Bar: Directory Title & Gender Filter Pills */}
      <div className="flex items-center justify-between gap-4">
        <Skeleton className="h-7 w-44 rounded-md border border-border/40 bg-muted/80" />

        {showGenderFilter && (
          <div className="flex shrink-0 items-center gap-1.5">
            <Skeleton className="h-7 w-10 rounded-full bg-muted/70" />
            <Skeleton className="h-7 w-12 rounded-full bg-muted/50" />
            <Skeleton className="h-7 w-14 rounded-full bg-muted/50" />
          </div>
        )}
      </div>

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

      {/* 3. Performer Poster Grid (2:3 Aspect Ratio) */}
      <div className={cn(MODEL_GRID_CLASS)}>
        {Array.from({ length: count }).map((_, i) => (
          <Skeleton
            key={i}
            className="aspect-2/3 w-full rounded-xl border border-border/80 bg-card/70 shadow-xs"
          />
        ))}
      </div>
    </div>
  );
}
