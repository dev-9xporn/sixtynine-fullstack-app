import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { VIDEO_GRID_CLASS } from "@/constants/layout";

interface StudioProfileSkeletonProps {
  /** Number of 16:9 video card placeholders to display below the studio hero banner */
  videoCount?: number;
  className?: string;
}

/**
 * Loading skeleton for individual studio channel pages (`/studios/[slug]`).
 * Matches the 3:1 cover banner, 1:1 square studio logo, and video grid proportions.
 */
export function StudioProfileSkeleton({
  videoCount = 8,
  className,
}: StudioProfileSkeletonProps) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading studio profile"
      className={cn("w-full space-y-6 pt-2 sm:space-y-8", className)}
    >
      {/* 1. Studio Profile Hero Banner Skeleton */}
      <section className="relative w-full overflow-hidden rounded-xl bg-transparent shadow-none ring-0 ring-border/50 md:bg-background md:shadow-xl md:ring-1">
        {/* Mobile & Tablet Layout */}
        <div className="relative flex w-full flex-col bg-transparent md:hidden">
          <div className="relative aspect-3/1 w-full overflow-hidden rounded-xl border border-border/40 bg-muted/60">
            <Skeleton className="h-full w-full rounded-[inherit] bg-muted/80" />
          </div>

          <div className="relative flex flex-col space-y-3 bg-transparent px-2 pt-2 pb-3 sm:px-3">
            <div className="relative z-10 -mt-10 flex items-start gap-3.5 sm:-mt-14 sm:gap-4">
              {/* Square Studio Logo Placeholder (1:1 Aspect Ratio) */}
              <Skeleton className="relative aspect-square w-20 shrink-0 rounded-xl border-2 border-primary/40 bg-muted/90 shadow-xl sm:w-24" />

              {/* Studio Title & Badges */}
              <div className="flex min-w-0 flex-1 flex-col space-y-2 pt-10 sm:pt-14">
                <Skeleton className="h-6 w-3/4 rounded-lg bg-muted/80 sm:h-7" />
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  <Skeleton className="h-4 w-20 rounded-full bg-muted/60" />
                  <Skeleton className="h-4 w-24 rounded-full bg-muted/60" />
                </div>
              </div>
            </div>

            {/* Description Lines */}
            <div className="space-y-1.5 pt-1">
              <Skeleton className="h-3 w-full rounded-md bg-muted/60" />
              <Skeleton className="h-3 w-4/5 rounded-md bg-muted/40" />
            </div>
          </div>
        </div>

        {/* Desktop Layout */}
        <div className="relative hidden w-full items-end overflow-hidden rounded-[inherit] bg-muted/50 md:flex md:h-80 lg:h-96 xl:h-104">
          <Skeleton className="absolute inset-0 h-full w-full rounded-[inherit] bg-muted/60" />
          <div className="pointer-events-none absolute inset-0 rounded-[inherit] bg-linear-to-t from-black/60 via-black/20 to-transparent" />

          <div className="absolute inset-x-0 bottom-0 z-10 flex flex-row items-end gap-6 p-6 md:p-8 lg:gap-8 lg:p-10">
            {/* Desktop Square Studio Logo (1:1 Aspect Ratio) */}
            <Skeleton className="relative mb-1 aspect-square shrink-0 rounded-2xl border-3 border-primary/50 bg-muted/90 shadow-2xl md:h-36 md:w-36 lg:h-40 lg:w-40 xl:h-44 xl:w-44" />

            {/* Desktop Details & Badges */}
            <div className="flex min-w-0 flex-1 flex-col space-y-3 pb-1 text-left">
              <Skeleton className="h-9 w-2/5 rounded-xl bg-muted/90 lg:h-10" />
              <div className="max-w-2xl space-y-1.5">
                <Skeleton className="h-4 w-full rounded-md bg-muted/70" />
                <Skeleton className="h-4 w-3/4 rounded-md bg-muted/50" />
              </div>

              <div className="flex items-center gap-2.5 pt-2">
                <Skeleton className="h-8 w-28 rounded-lg bg-muted/80" />
                <Skeleton className="h-8 w-32 rounded-lg bg-muted/70" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Studio Videos Grid Section Skeleton */}
      <div className="space-y-4">
        <Skeleton className="h-7 w-48 rounded-md border border-border/40 bg-muted/80" />

        <div className={cn(VIDEO_GRID_CLASS)}>
          {Array.from({ length: videoCount }).map((_, i) => (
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
    </div>
  );
}
