import { VideoGridSkeleton } from "@/components/skeletons/VideoGridSkeleton";
import { PAGINATION_CONFIG } from "@/constants/paginationConfig";

export default function MostViewedLoading() {
  return (
    <div className="pt-4">
      <VideoGridSkeleton
        count={PAGINATION_CONFIG.GRID_VIDEOS_LIMIT}
        showTitle={true}
        showCategoryRow={false}
      />
    </div>
  );
}
