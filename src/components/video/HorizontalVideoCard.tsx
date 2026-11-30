"use client";

import React from "react";
import Link from "next/link";
import { Eye, ThumbsUp, Clapperboard, User } from "lucide-react";
import { formatCompactNumber } from "@/utils/formatNumber";
import MetaTextLink from "./MetaTextLink";
import { VideoCardProps } from "@/types/video.types";
import { VideoCardMedia } from "./card/VideoCardMedia";
import { toSlug } from "@/utils/toSlug";
import { sendEntityEvent } from "@/utils/trackEntity";

/**
 * Compact horizontal video card used in desktop watch-page sidebars and drawers.
 */
export function HorizontalVideoCard({
  id,
  title,
  slug,
  thumbnailUrl,
  previewVideoUrl,
  duration,
  quality = "1080p",
  studios = [],
  models = [],
  views,
  likes,
  priority = false,
  onWatchlistToggle,
  isBookmarked = false,
}: VideoCardProps) {
  const videoId = id || slug;

  const handleWatchlistClick = (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (onWatchlistToggle && videoId) {
      onWatchlistToggle(videoId);
    }
  };

  const handleCardClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest("[data-meta-link='true']")) return;

    if (slug) {
      sendEntityEvent("media", slug, "click");
    }
  };

  const primaryStudio = studios[0];
  const visibleModels = models.slice(0, 2);
  const remainingModelsCount = models.length > 2 ? models.length - 2 : 0;

  return (
    <Link
      href={`/watch/${slug}`}
      prefetch={false}
      onClick={handleCardClick}
      aria-label={title}
      className="group relative flex w-full min-w-0 cursor-pointer gap-3 overflow-hidden rounded-xl border border-border/20 bg-card/40 p-2 transition-all duration-300 ease-out hover:border-border/60 hover:bg-card/80 active:scale-[0.98]"
      data-video-id={videoId}
    >
      {/* Subtle Hover Ambient Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 rounded-xl bg-linear-to-tr from-primary/0 via-primary/0 to-accent/0 opacity-0 blur-md transition-all duration-500 ease-out group-hover:from-primary/10 group-hover:via-secondary/5 group-hover:to-primary/15 group-hover:opacity-100"
      />

      {/* Sidebar 16:9 Thumbnail Container */}
      <div className="w-36 shrink-0 self-center sm:w-44">
        <VideoCardMedia
          title={title}
          thumbnailUrl={thumbnailUrl}
          previewVideoUrl={previewVideoUrl}
          duration={duration}
          quality={quality}
          priority={priority}
          isBookmarked={isBookmarked}
          onWatchlistToggle={handleWatchlistClick}
        />
      </div>

      {/* Video Title, Studio/Model Attribution & Metrics */}
      <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5">
        <div className="space-y-1">
          <h3 className="line-clamp-2 text-xs leading-snug font-bold text-foreground transition-colors duration-200 group-hover:text-primary sm:text-sm">
            {title}
          </h3>

          {(primaryStudio || visibleModels.length > 0) && (
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-[11px] leading-relaxed">
              {primaryStudio && (
                <div className="inline-flex shrink-0 items-center gap-1">
                  <Clapperboard
                    aria-hidden="true"
                    className="h-2.5 w-2.5 shrink-0 text-primary"
                  />
                  <MetaTextLink
                    key={primaryStudio.id}
                    href={`/studios/${primaryStudio.slug || toSlug(primaryStudio.name)}`}
                    label={primaryStudio.name}
                    className="shrink-0 font-semibold text-foreground/90 hover:text-primary"
                  />
                </div>
              )}

              {primaryStudio && visibleModels.length > 0 && (
                <span
                  aria-hidden="true"
                  className="shrink-0 text-[9px] text-muted-foreground/40"
                >
                  &bull;
                </span>
              )}

              {visibleModels.length > 0 && (
                <div className="flex items-center gap-1 truncate text-muted-foreground">
                  <User
                    aria-hidden="true"
                    className="h-2.5 w-2.5 shrink-0 text-muted-foreground/70"
                  />
                  {visibleModels.map((model, idx) => (
                    <MetaTextLink
                      key={model.id}
                      href={`/models/${model.slug || toSlug(model.name)}`}
                      label={model.name}
                      className="truncate hover:text-primary"
                      showComma={idx < visibleModels.length - 1}
                    />
                  ))}

                  {remainingModelsCount > 0 && (
                    <span className="ml-0.5 shrink-0 rounded bg-muted px-1 py-0.1 text-[9px] font-bold text-primary">
                      +{remainingModelsCount}
                    </span>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Views & Likes */}
        <div className="flex items-center gap-2 pt-1 font-mono text-[11px] text-muted-foreground/80">
          {views !== undefined && (
            <span className="flex items-center gap-1">
              <Eye
                aria-hidden="true"
                className="h-3 w-3 shrink-0 text-primary/70"
              />
              {formatCompactNumber(views)}
            </span>
          )}
          {likes !== undefined && (
            <>
              <span
                aria-hidden="true"
                className="text-[9px] text-muted-foreground/40"
              >
                &bull;
              </span>
              <span className="flex items-center gap-1">
                <ThumbsUp
                  aria-hidden="true"
                  className="h-3 w-3 shrink-0 text-primary/70"
                />
                {formatCompactNumber(likes)}
              </span>
            </>
          )}
        </div>
      </div>
    </Link>
  );
}
