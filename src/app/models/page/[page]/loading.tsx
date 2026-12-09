import { PageWrapper } from "@/components/common/PageWrapper";
import { ModelDirectorySkeleton } from "@/components/skeletons/ModelDirectorySkeleton";

export default function ModelsPaginatedLoading() {
  return (
    <PageWrapper>
      <ModelDirectorySkeleton
        showGenderFilter
        showAlphabetFilter
        count={12}
      />
    </PageWrapper>
  );
}