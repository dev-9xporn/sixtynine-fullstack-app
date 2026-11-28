"use client";

import { useState, useEffect } from "react";
import { Trash2, Loader2 } from "lucide-react";
import { VideoCard } from "@/components/video/VideoCard";
import { PageHeader } from "@/components/common/PageHeader";
import { EmptyState } from "@/components/common/EmptyState";
import { CustomPagination } from "@/components/common/CustomPagination";
import { VideoGridSkeleton } from "@/components/skeletons/VideoGridSkeleton";
import { useInteractionStore } from "@/store/useInteractionStore";
import { VIDEO_GRID_CLASS } from "@/constants/layout";
import { cn } from "@/lib/utils";

interface HistoryVideoItem {
  id: string;
  title: string;
  slug: string;
  thumbnailUrl?: string;
  previewVideoUrl?: string;
  duration: number;
  durationSeconds?: number;
  quality?: string;
  views?: number;
  likes?: number;
  studios?: Array<{ id: string; name: string; slug?: string }>;
  models?: Array<{ id: string; name: string; slug?: string }>;
  watchProgress: number;
  watchCount: number;
  lastWatchedAt?: string | null;
}

/**
 * Client-side watch history view with paginated history fetching,
 * resume progress bars, single-item removal, and bulk history clearing.
 */
export function HistoryPageClient() {
  const [items, setItems] = useState<HistoryVideoItem[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [isClearing, setIsClearing] = useState(false);

  const watchlistedIds = useInteractionStore((s) => s.watchlistedIds);
  const toggleWatchlist = useInteractionStore((s) => s.toggleWatchlist);

  useEffect(() => {
    let isMounted = true;

    async function loadHistory() {
      try {
        const res = await fetch(
          `/api/interactions/history?page=${currentPage}&limit=24`,
          { cache: "no-store" },
        );
        const json = await res.json();
        if (isMounted && json.success && json.data) {
          setItems(json.data.items || []);
          setTotalPages(json.data.totalPages || 1);
        }
      } catch (error) {
        console.error("[HistoryPage] Fetch failed:", error);
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadHistory();

    return () => {
      isMounted = false;
    };
  }, [currentPage]);

  const handlePageChange = (page: number) => {
    setIsLoading(true);
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleClearAll = async () => {
    if (isClearing || items.length === 0) return;
    setIsClearing(true);
    try {
      const res = await fetch("/api/interactions/history", {
        method: "DELETE",
      });
      if (res.ok) {
        setItems([]);
        setTotalPages(1);
        setCurrentPage(1);
      }
    } finally {
      setIsClearing(false);
    }
  };

  const handleRemoveSingle = async (mediaId: string) => {
    const previousItems = items;
    setItems((prev) => prev.filter((item) => item.id !== mediaId));

    try {
      const res = await fetch(
        `/api/interactions/history?mediaId=${encodeURIComponent(mediaId)}`,
        { method: "DELETE" },
      );
      if (!res.ok) {
        setItems(previousItems);
      }
    } catch {
      setItems(previousItems);
    }
  };

  return (
    <section className="space-y-5 sm:space-y-6">
      {/* Header Row */}
      <div className="flex items-center justify-between gap-4">
        <PageHeader title="Watch History" />

        {items.length > 0 && (
          <button
            type="button"
            onClick={handleClearAll}
            disabled={isClearing}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-destructive/10 px-3 py-1.5 text-xs font-semibold text-destructive transition-colors hover:bg-destructive/15 disabled:opacity-50 sm:text-sm"
          >
            {isClearing ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Trash2 className="h-3.5 w-3.5" />
            )}
            <span>Clear History</span>
          </button>
        )}
      </div>

      {/* Content */}
      {isLoading ? (
        <VideoGridSkeleton
          count={12}
          showTitle={false}
          showCategoryRow={false}
        />
      ) : items.length > 0 ? (
        <>
          <div className={cn(VIDEO_GRID_CLASS)}>
            {items.map((video, index) => {
              const totalSec = video.durationSeconds || video.duration || 0;
              const progressPercent =
                totalSec > 0
                  ? Math.min(
                      100,
                      Math.round((video.watchProgress / totalSec) * 100),
                    )
                  : 0;

              return (
                <div key={video.id} className="group/history relative">
                  <VideoCard
                    {...video}
                    href={`/watch/${video.slug}?autoplay=1`}
                    isBookmarked={watchlistedIds.includes(video.id)}
                    onWatchlistToggle={() =>
                      toggleWatchlist(video.id, {
                        ...video,
                        duration: String(video.duration),
                      })
                    }
                    priority={index < 4}
                  />

                  {/* Continue Watching Progress Bar */}
                  {progressPercent > 2 && (
                    <div className="mx-3 -mt-1 mb-1 h-1 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary transition-all"
                        style={{ width: `${progressPercent}%` }}
                      />
                    </div>
                  )}

                  {/* Single Item Remove Button (always visible on touch devices, hover on desktop) */}
                  <button
                    type="button"
                    onClick={() => handleRemoveSingle(video.id)}
                    className="absolute top-3.5 left-4 z-20 cursor-pointer rounded-lg bg-black/75 p-1.5 text-white/80 opacity-100 transition-opacity hover:bg-destructive hover:text-white sm:opacity-0 sm:group-hover/history:opacity-100"
                    title="Remove from history"
                    aria-label="Remove from history"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>

          {totalPages > 1 && (
            <CustomPagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={handlePageChange}
              maxVisiblePages={3}
            />
          )}
        </>
      ) : (
        <EmptyState
          title="No watch history yet"
          description="Videos you watch will appear here so you can easily pick up where you left off."
          showAction
          actionLabel="Explore Videos"
          actionHref="/"
        />
      )}
    </section>
  );
}