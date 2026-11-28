"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Image from "next/image";
import HlsVideoPlayer, { SubtitleTrack } from "./HlsVideoPlayer";
import { ImagePlaceholder } from "../ui/ImagePlaceholder";

interface InteractiveVideoPlayerProps {
  videoId: string;
  mediaId: string;
  posterUrl?: string | null;
  autoStart?: boolean;
  /** When true, resumes playback from saved watch history; otherwise starts at 0s and resets progress */
  resumeFromHistory?: boolean;
  className?: string;
}

interface CachedPlaybackSession {
  playbackToken: string;
  masterPlaylistUrl: string;
  storyboardUrl: string | null;
  subtitles: SubtitleTrack[];
  expiresAt: number;
}

/** In-memory session cache to prevent redundant token requests across re-mounts */
const playbackSessionCache = new Map<string, CachedPlaybackSession>();

/**
 * Retrieves an unexpired playback session from the local cache if available.
 */
function getValidCachedSession(videoId: string): CachedPlaybackSession | null {
  const cached = playbackSessionCache.get(videoId);
  if (cached && cached.expiresAt > Date.now()) {
    return cached;
  }
  return null;
}

export default function InteractiveVideoPlayer({
  videoId,
  mediaId,
  posterUrl,
  autoStart = false,
  resumeFromHistory = false,
  className = "aspect-video w-full",
}: InteractiveVideoPlayerProps) {
  const [hasUserStarted, setHasUserStarted] = useState<boolean>(autoStart);
  const [isUserInteracted, setIsUserInteracted] = useState<boolean>(autoStart);

  // Initialize synchronously from cache when available to avoid effect-driven state updates
  const [session, setSession] = useState<CachedPlaybackSession | null>(() =>
    getValidCachedSession(videoId),
  );

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isStreamPrewarmed, setIsStreamPrewarmed] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const isFetchingRef = useRef<boolean>(false);

  // =========================================================================
  // 1. Playback Session & Signed Stream Resolution
  // Fetches playback tokens and manifest URLs with configurable fetch priority.
  // =========================================================================
  const preparePlaybackSession = useCallback(
    async (isBackgroundPrewarm: boolean) => {
      if (isFetchingRef.current) return;

      const existing = getValidCachedSession(videoId);
      if (existing) {
        setSession((prev) => prev ?? existing);
        return;
      }

      isFetchingRef.current = true;
      if (!isBackgroundPrewarm) {
        setIsLoading(true);
      }
      setErrorMessage(null);

      try {
        const response = await fetch(`/api/v1/videos/${videoId}/token`, {
          headers: {
            "x-app-api-key": process.env.NEXT_PUBLIC_INTERNAL_API_KEY || "",
          },
          // Use low fetch priority during background prewarm to avoid starving critical page assets
          priority: isBackgroundPrewarm ? "low" : "high",
        });

        const contentType = response.headers.get("content-type");
        if (!contentType || !contentType.includes("application/json")) {
          throw new Error("Invalid server response format. Expected JSON.");
        }

        const result = await response.json();

        if (!response.ok) {
          if (response.status === 429) {
            const retryAfter = response.headers.get("Retry-After") || "30";
            throw new Error(
              `Too many requests. Please wait ${retryAfter} seconds and try again.`,
            );
          }
          throw new Error(result.error || "Failed to fetch signed URLs.");
        }

        const {
          playbackToken: token,
          masterPlaylistUrl: streamUrl,
          storyboardUrl: vttUrl,
          subtitles: subs,
        } = result.data || {};

        if (!streamUrl) {
          throw new Error("Playback stream URL not found in response.");
        }

        const sessionData: CachedPlaybackSession = {
          playbackToken: token || "",
          masterPlaylistUrl: streamUrl,
          storyboardUrl: vttUrl || null,
          subtitles: subs || [],
          expiresAt: Date.now() + 45 * 60 * 1000,
        };

        playbackSessionCache.set(videoId, sessionData);
        setSession(sessionData);
      } catch (error: unknown) {
        // Suppress error banners during passive background prewarm; surface only on explicit user action
        if (!isBackgroundPrewarm) {
          const displayMessage =
            error instanceof Error
              ? error.message
              : "Failed to load video stream. Please try again.";
          setErrorMessage(displayMessage);
        }
      } finally {
        isFetchingRef.current = false;
        setIsLoading(false);
      }
    },
    [videoId],
  );

  // =========================================================================
  // 2. Idle-Time Background Prewarm
  // Defers stream initialization until the main thread is idle after hydration,
  // ensuring zero impact on initial page load metrics (LCP / FCP).
  // =========================================================================
  useEffect(() => {
    if (session) return;

    if (autoStart) {
      let cancelled = false;
      queueMicrotask(() => {
        if (!cancelled) {
          void preparePlaybackSession(false);
        }
      });
      return () => {
        cancelled = true;
      };
    }

    // Respect user data-saving preferences by skipping background preloading
    const connection = (
      navigator as unknown as { connection?: { saveData?: boolean } }
    ).connection;
    if (connection?.saveData) return;

    let idleId: number | null = null;
    let fallbackTimer: ReturnType<typeof setTimeout> | null = null;

    const triggerBackgroundWarmup = () => {
      void preparePlaybackSession(true);
    };

    if (typeof window !== "undefined" && "requestIdleCallback" in window) {
      idleId = window.requestIdleCallback(triggerBackgroundWarmup, {
        timeout: 1200,
      });
    } else {
      fallbackTimer = setTimeout(triggerBackgroundWarmup, 350);
    }

    return () => {
      if (idleId !== null && "cancelIdleCallback" in window) {
        window.cancelIdleCallback(idleId);
      }
      if (fallbackTimer) clearTimeout(fallbackTimer);
    };
  }, [autoStart, session, preparePlaybackSession]);

  // =========================================================================
  // 3. User Play Trigger & Audio Context Unlock
  // =========================================================================
  const handlePlayClick = useCallback(async () => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        if (ctx.state === "suspended") {
          await ctx.resume();
        }
        ctx.close().catch(() => {});
      }
    } catch {
      // Ignore if AudioContext is restricted by browser policy
    }

    setIsUserInteracted(true);
    setHasUserStarted(true);

    // Fallback fetch if background prewarm has not completed or previously failed
    if (!session) {
      void preparePlaybackSession(false);
    }
  }, [session, preparePlaybackSession]);

  return (
    <div
      className={`relative overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-950 shadow-sm ${className}`}
    >
      {/* Mounts in prewarm mode once session is resolved so the first frame buffers silently */}
      {session?.masterPlaylistUrl && (
        <HlsVideoPlayer
          videoId={videoId}
          mediaId={mediaId}
          videoUrl={session.masterPlaylistUrl}
          playbackToken={session.playbackToken}
          posterUrl={posterUrl || undefined}
          storyboardUrl={session.storyboardUrl}
          subtitles={session.subtitles}
          autoPlay={true}
          resumeFromHistory={resumeFromHistory}
          isPrewarming={!hasUserStarted}
          isUserInteracted={isUserInteracted}
          onFirstFrameReady={() => setIsStreamPrewarmed(true)}
          className="w-full h-full"
        />
      )}

      {/* Poster & Play Trigger Overlay */}
      {!hasUserStarted && (
        <div
          onClick={() => void handlePlayClick()}
          className="absolute inset-0 z-30 w-full h-full cursor-pointer group flex items-center justify-center bg-zinc-100 dark:bg-zinc-950"
          role="button"
          aria-label="Play Video"
        >
          {posterUrl ? (
            <Image
              src={posterUrl}
              alt="Video Thumbnail"
              fill
              className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
              priority
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 70vw, 1000px"
            />
          ) : (
            <ImagePlaceholder
              aspectRatio="video"
              iconSize={40}
              label="No Poster Available"
              className="w-full h-full rounded-none border-none bg-muted/90 dark:bg-zinc-900"
            />
          )}

          <div className="absolute inset-0 bg-linear-to-t from-black/60 via-black/20 to-black/30 group-hover:from-black/70 group-hover:via-black/30 transition-colors duration-500" />

          <div className="absolute inset-0 z-10 flex items-center justify-center">
            <div className="relative w-12 h-12 sm:w-16 sm:h-16 md:w-20 md:h-20 rounded-full bg-white/15 dark:bg-black/40 backdrop-blur-md border border-white/30 text-white flex items-center justify-center shadow-2xl group-hover:bg-primary group-hover:border-primary group-hover:scale-110 transition-all duration-300">
              {isLoading ? (
                <div className="w-5 h-5 sm:w-6 sm:h-6 md:w-8 md:h-8 border-2 md:border-3 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <svg
                  className="w-6 h-6 sm:w-8 sm:h-8 md:w-10 md:h-10 translate-x-0.5 text-white transition-colors"
                  fill="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path d="M8 5v14l11-7z" />
                </svg>
              )}

              {/* Subtle ring indicator once the first video frame is prewarmed */}
              {isStreamPrewarmed && (
                <span
                  className="absolute -inset-0.5 rounded-full border border-white/40 pointer-events-none"
                  aria-hidden="true"
                />
              )}
            </div>
          </div>

          {errorMessage && (
            <div className="absolute bottom-4 left-4 right-4 bg-red-600/95 text-white text-sm p-3 rounded-lg text-center shadow-xl border border-red-500/50 backdrop-blur-md z-20">
              {errorMessage}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
