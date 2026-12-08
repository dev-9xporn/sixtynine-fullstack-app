"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { VideoCard } from "@/components/video/VideoCard";
import { CustomPagination } from "../common/CustomPagination";
import type { GridPaginatedVideosResponse } from "@/types/video.types";
import { PageHeader } from "../common/PageHeader";
import { EmptyState } from "../common/EmptyState";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { VIDEO_GRID_CLASS } from "@/constants/layout";
import { useInteractionStore } from "@/store/useInteractionStore";

interface VideoGridSectionProps {
  gridVideos: GridPaginatedVideosResponse;
  headerTitle?: string;
  headerAs?: "h1" | "h2";
  seeAllUrl?: string;
  onSeeAll?: () => void;
  seeAllText?: string;
  onPageChange?: (page: number) => void;
}

/**
 * Reusable responsive video grid section supporting optional section headers,
 * "See All" navigation links, persistent watchlist & session like count sync,
 * empty state fallback, and clean URL pagination.
 */
export function VideoGridSection({
  gridVideos,
  headerTitle,
  headerAs = "h1",
  seeAllUrl,
  onSeeAll,
  seeAllText = "See All",
  onPageChange,
}: VideoGridSectionProps) {
  const watchlistedIds = useInteractionStore((s) => s.watchlistedIds);
  const likeCountOverrides = useInteractionStore((s) => s.likeCountOverrides);
  const toggleWatchlist = useInteractionStore((s) => s.toggleWatchlist);
  const router = useRouter();

  const { videos = [], currentPage = 1, totalPages = 1 } = gridVideos;

  const hasSeeAll = Boolean(seeAllUrl || onSeeAll);
  const showHeader = Boolean(headerTitle || hasSeeAll);

  const handlePageChange = (page: number) => {
    if (onPageChange) {
      onPageChange(page);
    } else if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (page <= 1) {
        url.searchParams.delete("page");
      } else {
        url.searchParams.set("page", page.toString());
      }
      router.push(`${url.pathname}${url.search}`, { scroll: false });
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <section className="space-y-4 sm:space-y-6">
      {/* Optional Section Header */}
      {showHeader && (
        <div className="flex items-center justify-between gap-4">
          {headerTitle ? (
            <PageHeader title={headerTitle} as={headerAs} />
          ) : (
            <div />
          )}

          {hasSeeAll && (
            <div>
              {seeAllUrl ? (
                <Link
                  href={seeAllUrl}
                  className="group inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-primary transition-colors hover:text-primary/85 active:scale-95 sm:text-sm"
                >
                  <span>{seeAllText}</span>
                  <ArrowRight
                    aria-hidden="true"
                    className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1 sm:h-4 sm:w-4"
                  />
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={onSeeAll}
                  className="group inline-flex shrink-0 cursor-pointer items-center gap-1.5 text-xs font-semibold text-primary transition-colors hover:text-primary/85 active:scale-95 sm:text-sm"
                >
                  <span>{seeAllText}</span>
                  <ArrowRight
                    aria-hidden="true"
                    className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1 sm:h-4 sm:w-4"
                  />
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Video Cards Grid or Empty State */}
      {videos.length > 0 ? (
        <div className={cn(VIDEO_GRID_CLASS)}>
          {videos.map((video, index) => {
            const videoId = video.id || `video-${index}`;
            const isBookmarked = watchlistedIds.includes(videoId);
            const syncedLikes =
              likeCountOverrides[videoId] !== undefined
                ? likeCountOverrides[videoId]
                : (video.likes ?? 0);

            return (
              <VideoCard
                key={videoId}
                {...video}
                id={videoId}
                likes={syncedLikes}
                isBookmarked={isBookmarked}
                onWatchlistToggle={() =>
                  toggleWatchlist(videoId, {
                    id: videoId,
                    title: video.title,
                    slug: video.slug || "",
                    thumbnailUrl: video.thumbnailUrl,
                    duration: String(video.duration ?? ""),
                    quality: video.quality || "",
                    views: video.views,
                    likes: syncedLikes,
                    studios: video.studios,
                    models: video.models,
                  })
                }
                priority={index < 4}
              />
            );
          })}
        </div>
      ) : (
        <EmptyState
          title="Nothing to watch here yet!"
          description="We couldn't find any videos matching your criteria. Try exploring other categories or check back later."
          showAction
          actionLabel="Explore All Videos"
          actionHref="/"
        />
      )}

      {/* Paginated Directory Controls */}
      {!hasSeeAll && totalPages > 1 && videos.length > 0 && (
        <CustomPagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={handlePageChange}
          maxVisiblePages={3}
        />
      )}
    </section>
  );
}