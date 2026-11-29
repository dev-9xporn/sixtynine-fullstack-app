import { PageWrapper } from "@/components/common/PageWrapper";
import {
  VideoMetaSkeleton,
  UpNextSidebarSkeleton,
} from "@/components/skeletons/WatchVideoSkeleton";
import { VideoGridSkeleton } from "@/components/skeletons/VideoGridSkeleton";

export default function WatchVideoLoading() {
  return (
    <PageWrapper>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
        {/* Left Column: Video Player Skeleton & Metadata Skeleton */}
        <div className="lg:col-span-2 space-y-4 min-w-0">
          <div className="w-full aspect-video rounded-xl overflow-hidden bg-zinc-200 dark:bg-zinc-900 animate-pulse border border-zinc-200 dark:border-zinc-800" />
          <VideoMetaSkeleton />
        </div>

        {/* Right Column: Sidebar Skeleton */}
        <div className="w-full lg:col-span-1 space-y-4 min-w-0 pt-2 lg:pt-0">
          <UpNextSidebarSkeleton count={6} />
        </div>
      </div>

      {/* Bottom Section: Related Video Grid Skeleton */}
      <div className="pt-6 sm:pt-8 border-t border-border/30 mt-6 sm:mt-8">
        <VideoGridSkeleton
          showTitle={true}
          titleWidth="w-48"
          showCategoryRow={false}
          count={8}
        />
      </div>
    </PageWrapper>
  );
}
