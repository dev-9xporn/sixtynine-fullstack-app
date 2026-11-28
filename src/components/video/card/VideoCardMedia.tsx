"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import Image from "next/image";
import { Play, Clock, Heart } from "lucide-react";
import { ImagePlaceholder } from "@/components/ui/ImagePlaceholder";
import { formatDuration } from "@/utils/format-duration";

interface VideoBadgeProps {
  children: React.ReactNode;
  positionClass: string;
  className?: string;
}

/**
 * Overlay badge pill used for video resolution (e.g., 4K/1080p) and runtime duration.
 */
export function VideoBadge({
  children,
  positionClass,
  className = "",
}: VideoBadgeProps) {
  return (
    <div
      className={`absolute ${positionClass} z-10 flex items-center gap-1 rounded-md border border-white/15 bg-black/80 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-white uppercase shadow-md backdrop-blur-md transition-all duration-300 dark:border-white/10 dark:bg-zinc-950/85 ${className}`}
    >
      {children}
    </div>
  );
}

export interface VideoCardMediaProps {
  title: string;
  thumbnailUrl?: string | null;
  previewVideoUrl?: string | null;
  duration?: number | null;
  quality?: string | null;
  priority?: boolean;
  isBookmarked?: boolean;
  onWatchlistToggle?: (e: React.MouseEvent | React.TouchEvent) => void;
  aspectRatioClass?: string;
  containerClassName?: string;
}

/**
 * Interactive 16:9 media container for video cards.
 * Displays a static WebP thumbnail with hover/touch muted MP4 preview playback,
 * IntersectionObserver auto-pause, resolution/duration badges, and watchlist toggle.
 */
export function VideoCardMedia({
  title,
  thumbnailUrl,
  previewVideoUrl,
  duration,
  quality = "1080p",
  priority = false,
  isBookmarked = false,
  onWatchlistToggle,
  aspectRatioClass = "aspect-video",
  containerClassName = "",
}: VideoCardMediaProps) {
  const validPropUrl =
    thumbnailUrl && thumbnailUrl.trim() !== "" ? thumbnailUrl : "";
  const hasPreview = Boolean(previewVideoUrl && previewVideoUrl.trim() !== "");

  const [hasImageError, setHasImageError] = useState(false);
  const [isPlayingPreview, setIsPlayingPreview] = useState(false);
  const [isVideoReady, setIsVideoReady] = useState(false);
  const [isMobileActive, setIsMobileActive] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const startPreview = useCallback(() => {
    if (hasPreview && videoRef.current) {
      setIsPlayingPreview(true);
      const videoElement = videoRef.current;

      if (videoElement.readyState >= 2) {
        setIsVideoReady(true);
      }

      const playPromise = videoElement.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {});
      }
    }
  }, [hasPreview]);

  const stopPreview = useCallback(() => {
    if (hasPreview && videoRef.current) {
      setIsPlayingPreview(false);
      setIsMobileActive(false);
      setIsVideoReady(false);
      videoRef.current.pause();
      videoRef.current.currentTime = 0;
    }
  }, [hasPreview]);

  // Pause and reset preview video automatically when card scrolls out of viewport
  useEffect(() => {
    const cardElement = containerRef.current;
    if (!cardElement || !hasPreview) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) {
            stopPreview();
          }
        });
      },
      { threshold: 0.3 },
    );

    observer.observe(cardElement);
    return () => {
      if (cardElement) observer.unobserve(cardElement);
    };
  }, [hasPreview, stopPreview]);

  // Dismiss mobile touch preview when user taps outside the active card
  useEffect(() => {
    if (!isMobileActive) return;

    const handleTouchOutside = (event: TouchEvent | MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        stopPreview();
      }
    };

    document.addEventListener("touchstart", handleTouchOutside);
    document.addEventListener("mousedown", handleTouchOutside);

    return () => {
      document.removeEventListener("touchstart", handleTouchOutside);
      document.removeEventListener("mousedown", handleTouchOutside);
    };
  }, [isMobileActive, stopPreview]);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (!hasPreview) return;
    const target = e.target as HTMLElement;
    if (target.closest("[data-watchlist-button='true']")) return;

    if (!isMobileActive) {
      setIsMobileActive(true);
      startPreview();
    }
  };

  const isActiveState = (isPlayingPreview || isMobileActive) && hasPreview;
  const isVideoPlaying = isPlayingPreview && isVideoReady;
  const is4K = quality?.toUpperCase() === "4K";

  return (
    <div
      ref={containerRef}
      onMouseEnter={startPreview}
      onMouseLeave={stopPreview}
      onTouchStart={handleTouchStart}
      className={`relative ${aspectRatioClass} overflow-hidden rounded-lg bg-muted/80 shadow-xs transition-all duration-300 ease-out group-hover:shadow-md ${containerClassName}`}
    >
      {/* Static Thumbnail Image */}
      {validPropUrl && !hasImageError ? (
        <Image
          src={validPropUrl}
          alt={title || "Video thumbnail"}
          fill
          priority={priority}
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          onError={() => setHasImageError(true)}
          className={`object-cover transition-all duration-500 ease-out ${
            isVideoPlaying
              ? "scale-105 opacity-0"
              : isActiveState
                ? "scale-105"
                : "opacity-100 group-hover:scale-105"
          }`}
        />
      ) : (
        <div
          className={`absolute inset-0 transition-opacity duration-300 ${
            isVideoPlaying ? "pointer-events-none opacity-0" : "opacity-100"
          }`}
        >
          <ImagePlaceholder aspectRatio="video" iconSize={32} />
        </div>
      )}

      {/* Hover / Touch Muted MP4 Preview */}
      {hasPreview && (
        <>
          {isPlayingPreview && !isVideoReady && (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/50 backdrop-blur-[2px]">
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            </div>
          )}

          <video
            ref={videoRef}
            src={previewVideoUrl!}
            muted
            loop
            playsInline
            preload="metadata"
            disablePictureInPicture
            disableRemotePlayback
            aria-hidden="true"
            onCanPlay={() => setIsVideoReady(true)}
            onPlaying={() => setIsVideoReady(true)}
            className={`absolute inset-0 z-20 h-full w-full object-cover transition-opacity duration-300 ease-out ${
              isVideoPlaying
                ? "scale-105 opacity-100"
                : "pointer-events-none opacity-0"
            }`}
          />
        </>
      )}

      {/* Resolution / Quality Badge */}
      {quality && !isVideoPlaying && (
        <VideoBadge
          positionClass="top-2 left-2"
          className={
            is4K
              ? "border-amber-400/40 bg-linear-to-r from-amber-500/90 to-amber-600/90 font-extrabold text-black shadow-amber-500/20"
              : "border-primary/40 bg-black/80 font-bold text-primary"
          }
        >
          {quality}
        </VideoBadge>
      )}

      {/* Watchlist Bookmark Toggle Button */}
      {onWatchlistToggle && (
        <button
          type="button"
          data-watchlist-button="true"
          onClick={onWatchlistToggle}
          onTouchStart={(e) => e.stopPropagation()}
          onTouchEnd={onWatchlistToggle}
          aria-label={
            isBookmarked ? "Remove from Watchlist" : "Add to Watchlist"
          }
          className={`absolute top-2 right-2 z-30 cursor-pointer rounded-full border p-1.5 backdrop-blur-md transition-all duration-300 ${
            isBookmarked
              ? "scale-100 border-rose-400 bg-rose-500/90 text-white opacity-100 shadow-lg"
              : "border-white/20 bg-black/60 text-white/90 opacity-90 hover:scale-110 hover:text-rose-400 active:scale-90 sm:opacity-0 sm:group-hover:opacity-100 dark:bg-zinc-900/80"
          }`}
        >
          <Heart
            aria-hidden="true"
            className={`h-3.5 w-3.5 transition-all duration-200 ${
              isBookmarked
                ? "fill-white text-white"
                : "fill-black/20 text-white hover:text-rose-400"
            }`}
          />
        </button>
      )}

      {/* Center Play Indicator Overlay */}
      {hasPreview && !isVideoPlaying && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-black/35 transition-opacity duration-300 ease-out ${
            isActiveState ? "opacity-100" : "opacity-0 group-hover:opacity-100"
          }`}
        >
          <div
            className={`flex h-8 w-8 transform items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-transform duration-300 ease-out ${
              isActiveState ? "scale-100" : "scale-90 group-hover:scale-100"
            }`}
          >
            <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
          </div>
        </div>
      )}

      {/* Runtime Duration Badge */}
      {!isVideoPlaying && (
        <VideoBadge positionClass="bottom-2 right-2 font-mono">
          <Clock aria-hidden="true" className="h-3 w-3 shrink-0 text-primary" />
          <span>{formatDuration(duration)}</span>
        </VideoBadge>
      )}
    </div>
  );
}
