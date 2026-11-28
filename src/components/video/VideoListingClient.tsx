"use client";

import {
  CategoryRowScroller,
  CategoryItem,
} from "@/components/common/CategoryRowScroller";
import { VideoGridSection } from "@/components/video/VideoGridSection";
import { PageWrapper } from "@/components/common/PageWrapper";
import type { GridPaginatedVideosResponse } from "@/types/video.types";
import { useRouter, useSearchParams, usePathname } from "next/navigation";

interface VideoListingClientProps {
  initialCategories?: CategoryItem[];
  initialVideoResponse: GridPaginatedVideosResponse;
  headerTitle?: string;
}

/**
 * Client directory shell for video feeds combining a sticky category filter bar
 * with URL-synchronized paginated video grids.
 */
export default function VideoListingClient({
  initialCategories,
  initialVideoResponse,
  headerTitle,
}: VideoListingClientProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const selectedCategory = searchParams.get("category") || "all";

  const handleCategoryChange = (slug: string) => {
    const newParams = new URLSearchParams(searchParams.toString());

    if (slug && slug !== "all") {
      newParams.set("category", slug);
    } else {
      newParams.delete("category");
    }

    newParams.delete("page");

    const queryStr = newParams.toString();
    router.push(queryStr ? `${pathname}?${queryStr}` : pathname, {
      scroll: false,
    });
  };

  const handlePageChange = (page: number) => {
    const newParams = new URLSearchParams(searchParams.toString());

    if (page > 1) {
      newParams.set("page", page.toString());
    } else {
      newParams.delete("page");
    }

    const queryStr = newParams.toString();
    router.push(queryStr ? `${pathname}?${queryStr}` : pathname, {
      scroll: false,
    });
  };

  const hasCategories = Boolean(
    initialCategories && initialCategories.length > 0,
  );

  return (
    <PageWrapper
      className={
        hasCategories
          ? "-mt-2 space-y-3 pt-0 sm:-mt-3 sm:space-y-4 sm:pt-0"
          : ""
      }
    >
      {/* Sticky Category Filter Bar */}
      {hasCategories && initialCategories && (
        <div className="sticky top-16 z-40 -mx-2 transform-gpu border-b border-border/40 bg-background/95 px-2 backdrop-blur-md sm:-mx-4 sm:px-4">
          <CategoryRowScroller
            categories={initialCategories}
            selectedCategorySlug={selectedCategory}
            onSelectCategory={handleCategoryChange}
          />
        </div>
      )}

      {/* Video Grid and Pagination */}
      <div>
        <VideoGridSection
          gridVideos={initialVideoResponse}
          headerTitle={headerTitle}
          onPageChange={handlePageChange}
        />
      </div>
    </PageWrapper>
  );
}