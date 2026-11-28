import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { VIDEO_GRID_CLASS } from "@/constants/layout";

/**
 * Loading skeleton for the watch page video title, metrics bar,
 * action pills, performer/studio chips, and description box.
 */
export function VideoMetaSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading video details"
      className="w-full space-y-4 pt-2"
    >
      <Skeleton className="h-8 w-3/4 rounded-lg bg-muted/80" />
      <div className="flex flex-col justify-between gap-4 border-b border-border/40 pb-2 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <Skeleton className="h-5 w-24 rounded-md bg-muted/70" />
          <Skeleton className="h-5 w-32 rounded-md bg-muted/70" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-8 w-20 rounded-full bg-muted/60" />
          <Skeleton className="h-8 w-20 rounded-full bg-muted/60" />
        </div>
      </div>
      <div className="flex items-center gap-3 py-2">
        <Skeleton className="h-10 w-32 rounded-xl bg-muted/60" />
        <Skeleton className="h-10 w-28 rounded-xl bg-muted/60" />
      </div>
      <Skeleton className="h-24 w-full rounded-2xl bg-muted/30" />
    </div>
  );
}

/**
 * Loading skeleton for the watch page related/up-next recommendations.
 * Renders a responsive grid below `lg` and a compact horizontal list on desktop.
 */
export function UpNextSidebarSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading recommended videos"
      className="w-full min-w-0 space-y-3"
    >
      {/* Header Title Placeholder */}
      <Skeleton className="mb-4 h-6 w-40 rounded-md bg-muted/80" />

      {/* Mobile & Tablet Grid Layout (< lg) */}
      <div className={cn(VIDEO_GRID_CLASS, "lg:hidden")}>
        {Array.from({ length: count }).map((_, i) => (
          <div
            key={`mob-skel-${i}`}
            className="flex w-full flex-col space-y-2.5"
          >
            <Skeleton className="aspect-video w-full rounded-xl border border-border/80 bg-card/70 shadow-xs" />
            <div className="space-y-1.5 px-0.5">
              <Skeleton className="h-4 w-5/6 rounded-md bg-muted/80" />
              <Skeleton className="h-3 w-1/2 rounded-md bg-muted/50" />
            </div>
          </div>
        ))}
      </div>

      {/* Desktop Horizontal Side-by-Side List (>= lg) */}
      <div className="hidden gap-2.5 lg:flex lg:flex-col">
        {Array.from({ length: count }).map((_, i) => (
          <div key={`desk-skel-${i}`} className="flex w-full gap-3">
            <Skeleton className="aspect-video w-36 shrink-0 rounded-lg bg-muted/80 sm:w-44" />
            <div className="flex min-w-0 flex-1 flex-col gap-2 pt-1">
              <Skeleton className="h-4 w-full rounded-md bg-muted/80" />
              <Skeleton className="h-3 w-3/4 rounded-md bg-muted/60" />
              <Skeleton className="mt-auto h-3 w-1/2 rounded-md bg-muted/40" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
