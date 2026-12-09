import { PageWrapper } from "@/components/common/PageWrapper";
import { StudioDirectorySkeleton } from "@/components/skeletons/StudioDirectorySkeleton";

export default function StudiosPaginatedLoading() {
  return (
    <PageWrapper>
      <StudioDirectorySkeleton showAlphabetFilter count={12} />
    </PageWrapper>
  );
}
