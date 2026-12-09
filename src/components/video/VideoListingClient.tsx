"use client";

import { useTransition } from "react";
import {
  CategoryRowScroller,
  CategoryItem,
} from "@/components/common/CategoryRowScroller";
import { VideoGridSection } from "@/components/video/VideoGridSection";
import { PageWrapper } from "@/components/common/PageWrapper";
import type { GridPaginatedVideosResponse } from "@/types/video.types";
import { useRouter, usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

interface VideoListingClientProps {
  initialCategories?: CategoryItem[];
  initialVideoResponse: GridPaginatedVideosResponse;
  headerTitle?: string;
}

export default function VideoListingClient({
  initialCategories,
  initialVideoResponse,
  headerTitle,
}: VideoListingClientProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();

  const categoryMatch = pathname.match(/^\/videos\/category\/([^/]+)/);
  const selectedCategory = categoryMatch ? categoryMatch[1] : "all";

  const navigateSmoothly = (targetUrl: string) => {
    startTransition(() => {
      router.push(targetUrl);
    });
  };

  const handleCategoryChange = (slug: string) => {
    if (slug && slug !== "all") {
      navigateSmoothly(`/videos/category/${slug}`);
    } else {
      navigateSmoothly("/");
    }
  };

  const handlePageChange = (page: number) => {
    // 1. Model profile routes (`/models/[slug]` or `/models/[slug]/page/[page]`)
    const modelMatch = pathname.match(/^\/models\/([^/]+)/);
    if (modelMatch && modelMatch[1] !== "browse" && modelMatch[1] !== "page") {
      const modelSlug = modelMatch[1];
      navigateSmoothly(
        page > 1 ? `/models/${modelSlug}/page/${page}` : `/models/${modelSlug}`,
      );
      return;
    }

    // 2. Category archive routes (`/videos/category/[slug]` or `/videos/category/[slug]/page/[page]`)
    if (categoryMatch) {
      const catSlug = categoryMatch[1];
      navigateSmoothly(
        page > 1
          ? `/videos/category/${catSlug}/page/${page}`
          : `/videos/category/${catSlug}`,
      );
      return;
    }

    // 3. Canonical root-level `/most-viewed` route
    if (pathname === "/most-viewed") {
      navigateSmoothly(
        page > 1 ? `/videos/most-viewed/page/${page}` : "/most-viewed",
      );
      return;
    }

    // 4. Home feed (`/`) or paginated latest feed (`/videos/latest/page/[page]`)
    if (pathname === "/" || pathname.startsWith("/videos/latest")) {
      navigateSmoothly(page > 1 ? `/videos/latest/page/${page}` : "/");
      return;
    }

    // 5. Other sorted feeds (`/videos/trending`, `/videos/most-liked`, etc.)
    const sortMatch = pathname.match(/^\/videos\/([^/]+)/);
    if (sortMatch) {
      const sortSlug = sortMatch[1];
      if (sortSlug === "most-viewed" && page === 1) {
        navigateSmoothly("/most-viewed");
        return;
      }
      navigateSmoothly(
        page > 1 ? `/videos/${sortSlug}/page/${page}` : `/videos/${sortSlug}`,
      );
      return;
    }

    // Fallback to latest video feed
    navigateSmoothly(page > 1 ? `/videos/latest/page/${page}` : "/");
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
      {/* Sticky Category Filter Bar (Stays fixed while grid transitions) */}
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
      <div
        className={cn(
          "transition-opacity duration-200",
          isPending && "pointer-events-none opacity-60",
        )}
      >
        <VideoGridSection
          key={pathname}
          gridVideos={initialVideoResponse}
          headerTitle={headerTitle}
          onPageChange={handlePageChange}
        />
      </div>
    </PageWrapper>
  );
}
