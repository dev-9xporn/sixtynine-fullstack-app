"use client";

import { HorizontalVideoCard } from "./HorizontalVideoCard";
import { VideoCard } from "./VideoCard";
import { PageHeader } from "../common/PageHeader";
import { VideoCardProps } from "@/types/video.types";
import { cn } from "@/lib/utils";
import { VIDEO_GRID_CLASS } from "@/constants/layout";
import { useInteractionStore } from "@/store/useInteractionStore";

interface UpNextSidebarProps {
  videos: VideoCardProps[];
  title?: string;
}

/**
 * Watch-page recommendations list.
 * Renders a responsive grid below `lg` and a compact horizontal sidebar list on desktop,
 * wired directly to the persistent client watchlist store.
 */
export function UpNextSidebar({
  videos,
  title = "Recommended Videos",
}: UpNextSidebarProps) {
  const watchlistedIds = useInteractionStore((s) => s.watchlistedIds);
  const toggleWatchlist = useInteractionStore((s) => s.toggleWatchlist);

  const handleToggle = (video: VideoCardProps, fallbackId: string) => {
    const targetId = video.id || fallbackId;
    toggleWatchlist(targetId, {
      id: targetId,
      title: video.title,
      slug: video.slug || "",
      thumbnailUrl: video.thumbnailUrl,
      duration: String(video.duration ?? ""),
      quality: video.quality || "",
      views: video.views,
      likes: video.likes,
      studios: video.studios,
      models: video.models,
    });
  };

  return (
    <aside aria-label={title} className="w-full min-w-0 space-y-3">
      <PageHeader title={title} as="h2" />

      {/* Mobile & Tablet Grid (< lg) */}
      <div className={cn(VIDEO_GRID_CLASS, "lg:hidden")}>
        {videos.map((video, index) => {
          const itemKey = video.id || video.slug || `mob-rec-${index}`;
          return (
            <VideoCard
              key={itemKey}
              {...video}
              isBookmarked={watchlistedIds.includes(video.id || itemKey)}
              onWatchlistToggle={() => handleToggle(video, itemKey)}
              priority={index < 2}
            />
          );
        })}
      </div>

      {/* Desktop Horizontal Compact List (>= lg) */}
      <div className="hidden gap-2.5 lg:flex lg:flex-col">
        {videos.map((video, index) => {
          const itemKey = video.id || video.slug || `desk-rec-${index}`;
          return (
            <HorizontalVideoCard
              key={itemKey}
              {...video}
              isBookmarked={watchlistedIds.includes(video.id || itemKey)}
              onWatchlistToggle={() => handleToggle(video, itemKey)}
              priority={index < 2}
            />
          );
        })}
      </div>
    </aside>
  );
}
