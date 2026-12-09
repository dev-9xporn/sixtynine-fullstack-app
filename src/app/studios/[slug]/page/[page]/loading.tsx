import { PageWrapper } from "@/components/common/PageWrapper";
import { ModelProfileSkeleton } from "@/components/skeletons/ModelProfileSkeleton";

export default function StudioProfilePaginatedLoading() {
  return (
    <PageWrapper className="space-y-6 sm:space-y-8">
      <ModelProfileSkeleton videoCount={8} />
    </PageWrapper>
  );
}
