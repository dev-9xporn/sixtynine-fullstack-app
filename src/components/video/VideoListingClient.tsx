"use client";

import {
  CategoryRowScroller,
  CategoryItem,
} from "@/components/common/CategoryRowScroller";
import { VideoGridSection } from "@/components/video/VideoGridSection";
import { PageWrapper } from "@/components/common/PageWrapper";
import type { GridPaginatedVideosResponse } from "@/types/video.types";
import { useRouter, usePathname } from "next/navigation";

interface VideoListingClientProps {
  initialCategories?: CategoryItem[];
  initialVideoResponse: GridPaginatedVideosResponse;
  headerTitle?: string;
}

/**
 * Client wrapper for video directory grids.
 * Coordinates category filter navigation and route-aware pagination
 * across home, category, model profile, and sorted video feeds.
 */
export default function VideoListingClient({
  initialCategories,
  initialVideoResponse,
  headerTitle,
}: VideoListingClientProps) {
  const router = useRouter();
  const pathname = usePathname();

  const categoryMatch = pathname.match(/^\/videos\/category\/([^/]+)/);
  const selectedCategory = categoryMatch ? categoryMatch[1] : "all";

  /**
   * Navigates to the selected category archive or returns to the root feed.
   */
  const handleCategoryChange = (slug: string) => {
    if (slug && slug !== "all") {
      router.push(`/videos/category/${slug}`);
    } else {
      router.push("/");
    }
  };

  /**
   * Resolves the canonical path for page 1 or paginated `/page/[n]` path
   * based on the active directory route.
   */
  const handlePageChange = (page: number) => {
    // 1. Model profile routes (`/models/[slug]` or `/models/[slug]/page/[page]`)
    const modelMatch = pathname.match(/^\/models\/([^/]+)/);
    if (modelMatch && modelMatch[1] !== "browse") {
      const modelSlug = modelMatch[1];
      router.push(
        page > 1 ? `/models/${modelSlug}/page/${page}` : `/models/${modelSlug}`,
      );
      return;
    }

    // 2. Category archive routes (`/videos/category/[slug]` or `/videos/category/[slug]/page/[page]`)
    if (categoryMatch) {
      const catSlug = categoryMatch[1];
      router.push(
        page > 1
          ? `/videos/category/${catSlug}/page/${page}`
          : `/videos/category/${catSlug}`,
      );
      return;
    }

    // 3. Canonical root-level `/most-viewed` route
    if (pathname === "/most-viewed") {
      router.push(
        page > 1 ? `/videos/most-viewed/page/${page}` : "/most-viewed",
      );
      return;
    }

    // 4. Home feed (`/`) or paginated latest feed (`/videos/latest/page/[page]`)
    if (pathname === "/" || pathname.startsWith("/videos/latest")) {
      router.push(page > 1 ? `/videos/latest/page/${page}` : "/");
      return;
    }

    // 5. Other sorted feeds (`/videos/trending`, `/videos/most-liked`, etc.)
    const sortMatch = pathname.match(/^\/videos\/([^/]+)/);
    if (sortMatch) {
      const sortSlug = sortMatch[1];
      if (sortSlug === "most-viewed" && page === 1) {
        router.push("/most-viewed");
        return;
      }
      router.push(
        page > 1 ? `/videos/${sortSlug}/page/${page}` : `/videos/${sortSlug}`,
      );
      return;
    }

    // Fallback to latest video feed
    router.push(page > 1 ? `/videos/latest/page/${page}` : "/");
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
