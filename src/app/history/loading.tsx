import { PageWrapper } from "@/components/common/PageWrapper";
import { VideoGridSkeleton } from "@/components/skeletons/VideoGridSkeleton";

export default function HistoryLoading() {
  return (
    <PageWrapper className="pt-4">
      <VideoGridSkeleton count={8} showTitle={true} showCategoryRow={false} />
    </PageWrapper>
  );
}