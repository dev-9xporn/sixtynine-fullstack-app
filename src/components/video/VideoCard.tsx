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
 * Primary vertical video card for directory grids, profile pages, and search results.
 * Navigates to `/watch/[slug]`, tracks media click events (excluding nested studio/model pills),
 * and supports instant watchlist bookmarking.
 */
export function VideoCard({
  id,
  title,
  slug,
  href,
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
  onClick,
}: VideoCardProps) {
  const videoId = id || slug;

  const handleWatchlistClick = (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (onWatchlistToggle && videoId) {
      onWatchlistToggle(videoId);
    }
  };

  const primaryStudio = studios[0];
  const remainingStudiosCount = studios.length > 1 ? studios.length - 1 : 0;

  const visibleModels = models.slice(0, 2);
  const remainingModelsCount = models.length > 2 ? models.length - 2 : 0;

  const handleCardClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    // Skip media click tracking when user clicks an embedded studio or performer pill
    const target = e.target as HTMLElement;
    if (target.closest("[data-meta-link='true']")) return;

    if (slug) {
      sendEntityEvent("media", slug, "click");
    }

    onClick?.();
  };

  return (
    <Link
      href={href || `/watch/${slug}`}
      prefetch={false}
      onClick={handleCardClick}
      aria-label={title}
      className="group relative flex cursor-pointer flex-col overflow-hidden rounded-xl bg-transparent px-2.5 py-2 transition-all duration-300 ease-out active:scale-[0.98]"
      data-video-id={videoId}
    >
      {/* Subtle Hover Ambient Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 rounded-xl bg-linear-to-tr from-primary/0 via-primary/0 to-accent/0 opacity-0 blur-md transition-all duration-500 ease-out group-hover:from-primary/10 group-hover:via-secondary/5 group-hover:to-primary/15 group-hover:opacity-100"
      />

      {/* 16:9 Thumbnail & Hover Preview Container */}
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

      {/* Video Title, Studio/Performer Pills & Stats */}
      <div className="flex flex-col space-y-1.5 px-0.5 pt-2">
        <h3 className="truncate text-xs leading-snug font-bold text-foreground transition-colors duration-200 group-hover:text-primary sm:text-sm">
          {title}
        </h3>

        {(primaryStudio || visibleModels.length > 0) && (
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] leading-relaxed">
            {primaryStudio && (
              <div className="flex shrink-0 items-center gap-1">
                <div className="inline-flex items-center gap-1 rounded-md border border-border/60 bg-muted/90 px-2 py-0.5 text-[10px] font-bold text-foreground transition-colors dark:bg-zinc-800/90 dark:text-zinc-200">
                  <Clapperboard
                    aria-hidden="true"
                    className="h-2.5 w-2.5 shrink-0 text-primary"
                  />
                  <MetaTextLink
                    key={primaryStudio.id}
                    href={`/studios/${primaryStudio.slug || toSlug(primaryStudio.name)}`}
                    label={primaryStudio.name}
                    className="border-none bg-transparent p-0 text-foreground hover:bg-transparent hover:text-primary dark:bg-transparent dark:text-zinc-200 dark:hover:text-primary"
                  />
                </div>
                {remainingStudiosCount > 0 && (
                  <span className="shrink-0 rounded-md border border-border/40 bg-muted/80 px-1.5 py-0.5 text-[9px] font-extrabold text-primary dark:bg-zinc-800">
                    +{remainingStudiosCount}
                  </span>
                )}
              </div>
            )}

            {primaryStudio && visibleModels.length > 0 && (
              <span
                aria-hidden="true"
                className="hidden shrink-0 text-[9px] text-muted-foreground/40 sm:inline"
              >
                &bull;
              </span>
            )}

            {visibleModels.length > 0 && (
              <div className="flex shrink-0 flex-wrap items-center gap-1">
                <User
                  aria-hidden="true"
                  className="ml-0.5 h-2.5 w-2.5 shrink-0 text-muted-foreground/70"
                />
                {visibleModels.map((model) => (
                  <MetaTextLink
                    key={model.id}
                    href={`/models/${model.slug || toSlug(model.name)}`}
                    label={model.name}
                  />
                ))}

                {remainingModelsCount > 0 && (
                  <span className="shrink-0 rounded-md border border-border/40 bg-muted/80 px-1.5 py-0.5 text-[9px] font-extrabold text-primary dark:bg-zinc-800">
                    +{remainingModelsCount}
                  </span>
                )}
              </div>
            )}
          </div>
        )}

        {/* Views & Likes Footer */}
        <div className="flex items-center gap-2 pt-0.5 font-mono text-[11px] text-muted-foreground/80">
          <span className="flex items-center gap-1">
            <Eye
              aria-hidden="true"
              className="h-3 w-3 shrink-0 text-primary/70"
            />
            {formatCompactNumber(views || 0)}
          </span>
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
            {formatCompactNumber(likes || 0)}
          </span>
        </div>
      </div>
    </Link>
  );
}
