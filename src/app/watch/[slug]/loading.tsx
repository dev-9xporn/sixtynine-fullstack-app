import { PageWrapper } from "@/components/common/PageWrapper";
import {
  VideoMetaSkeleton,
  UpNextSidebarSkeleton,
} from "@/components/skeletons/WatchVideoSkeleton";

export default function WatchVideoLoading() {
  return (
    <PageWrapper>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
        {/* Left Column: Video Player Skeleton & Metadata Skeleton */}
        <div className="lg:col-span-2 space-y-4 min-w-0">
          <div className="relative w-full aspect-video min-h-52.5 sm:min-h-90 rounded-xl overflow-hidden bg-zinc-900 animate-pulse border border-zinc-200 dark:border-zinc-800" />
          <VideoMetaSkeleton />
        </div>

        {/* Right Column: Sidebar Skeleton */}
        <div className="w-full lg:col-span-1 space-y-4 min-w-0 pt-2 lg:pt-0">
          <UpNextSidebarSkeleton count={6} />
        </div>
      </div>
    </PageWrapper>
  );
}
