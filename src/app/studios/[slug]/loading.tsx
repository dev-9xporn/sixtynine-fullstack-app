import { PageWrapper } from "@/components/common/PageWrapper";
import { StudioProfileSkeleton } from "@/components/skeletons/StudioProfileSkeleton";

export default function StudioProfileLoading() {
  return (
    <PageWrapper className="space-y-6 sm:space-y-8">
      <StudioProfileSkeleton videoCount={8} />
    </PageWrapper>
  );
}