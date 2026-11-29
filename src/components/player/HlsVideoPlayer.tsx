"use client";

import { ComponentProps, useEffect, useMemo, useRef, useState } from "react";
import { VideoPlayer } from "@videojs/react/video";
import { HlsJsVideo } from "@videojs/react/media/hlsjs-video";
import { VideoSkin } from "@/components/videojs/video/skin";

export interface SubtitleTrack {
  src: string;
  srcLang: string;
  label: string;
  default?: boolean;
}

interface HlsVideoPlayerProps {
  videoId: string;
  mediaId: string;
  videoUrl: string;
  playbackToken?: string | null;
  posterUrl?: string;
  storyboardUrl?: string | null;
  className?: string;
  autoPlay?: boolean;
  /** Resumes from saved timestamp only when navigated from Watch History */
  resumeFromHistory?: boolean;
  /** When true, buffers only the initial frame in the background without starting playback */
  isPrewarming?: boolean;
  isUserInteracted?: boolean;
  loop?: boolean;
  subtitles?: SubtitleTrack[];
  defaultVolume?: number;
  onFirstFrameReady?: () => void;
}

type HlsJsVideoConfigProps = ComponentProps<typeof HlsJsVideo> & {
  config?: Record<string, unknown>;
};

/** Maximum forward buffer allowed (in seconds) before holding further segment downloads */
const MAX_AHEAD_BUFFER_SECONDS = 6;

/**
 * Calculates how many seconds of media are currently buffered ahead of the playhead.
 */
function getBufferedAhead(videoEl: HTMLVideoElement): number {
  const { currentTime, buffered } = videoEl;
  for (let i = 0; i < buffered.length; i++) {
    if (
      buffered.start(i) <= currentTime + 0.5 &&
      buffered.end(i) >= currentTime
    ) {
      return buffered.end(i) - currentTime;
    }
  }
  return 0;
}

export default function HlsVideoPlayer({
  mediaId,
  videoUrl,
  playbackToken,
  posterUrl,
  storyboardUrl,
  className = "aspect-video w-full",
  autoPlay = true,
  resumeFromHistory = false,
  isPrewarming = false,
  isUserInteracted = false,
  loop = false,
  subtitles = [],
  defaultVolume = 0.8,
  onFirstFrameReady,
}: HlsVideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const isPrewarmingRef = useRef(isPrewarming);
  const isSeekingRef = useRef(false);

  useEffect(() => {
    isPrewarmingRef.current = isPrewarming;
  }, [isPrewarming]);

  // Tracks when the initial video frame is decoded to dismiss the loading spinner overlay
  const [readyVideoUrl, setReadyVideoUrl] = useState<string | null>(null);
  const isInitialBuffering =
    autoPlay && !isPrewarming && readyVideoUrl !== videoUrl;

  const [unlockedStoryboard, setUnlockedStoryboard] = useState<{
    sourceUrl: string;
    ready: boolean;
  } | null>(null);

  const [storyboardBlob, setStoryboardBlob] = useState<{
    sourceUrl: string;
    blobUrl: string;
  } | null>(null);

  // =========================================================================
  // 1. Network-Level Bandwidth & Buffer Guard (Fetch + XHR Interceptor)
  // Holds segment requests when paused or when the forward buffer limit is met,
  // and injects playback tokens for protected endpoints.
  // =========================================================================
  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl) return;

    const originalFetch = window.fetch.bind(window);
    const originalXhrOpen = XMLHttpRequest.prototype.open;
    const originalXhrSend = XMLHttpRequest.prototype.send;

    const isMediaSegmentUrl = (url: string) =>
      /\.(ts|m4s|aac|mp4)(\?|$)/i.test(url) && !url.includes("preview");

    // Registry of pending segment requests waiting for playback resume or buffer drain
    const pendingReleaseCallbacks = new Set<() => void>();

    const releaseHeldRequests = () => {
      pendingReleaseCallbacks.forEach((cb) => cb());
      pendingReleaseCallbacks.clear();
    };

    const shouldHoldRequest = (url: string): boolean => {
      if (!isMediaSegmentUrl(url) || !videoRef.current) return false;
      const v = videoRef.current;

      // Never block initial segment downloads before the first frame is ready
      if (v.readyState < 2) return false;

      // Allow immediate segment fetching during user seek operations
      if (isSeekingRef.current) return false;

      // Halt new segment downloads immediately while the player is paused
      if (v.paused) return true;

      // Cap forward buffer during active playback to conserve bandwidth
      const ahead = getBufferedAhead(v);
      if (ahead >= MAX_AHEAD_BUFFER_SECONDS) return true;

      return false;
    };

    const waitUntilAllowed = (url: string): Promise<void> => {
      if (!shouldHoldRequest(url)) return Promise.resolve();

      return new Promise<void>((resolve) => {
        let timer: ReturnType<typeof setInterval> | null = null;

        const done = () => {
          if (timer) clearInterval(timer);
          pendingReleaseCallbacks.delete(done);
          resolve();
        };

        pendingReleaseCallbacks.add(done);

        // Poll every 400ms to check if playback resumed or buffer drained below threshold
        timer = setInterval(() => {
          if (!shouldHoldRequest(url)) {
            done();
          }
        }, 400);
      });
    };

    // Intercept Fetch API requests
    window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
      const url =
        typeof input === "string"
          ? input
          : input instanceof URL
            ? input.toString()
            : input.url;

      if (shouldHoldRequest(url)) {
        await waitUntilAllowed(url);
      }

      // Append playback token to internal video proxy requests if not already signed
      let finalInput = input;
      if (
        typeof url === "string" &&
        url.includes("/api/v1/videos/") &&
        !url.includes("X-Amz-Signature") &&
        playbackToken &&
        !url.includes("token=")
      ) {
        const sep = url.includes("?") ? "&" : "?";
        const taggedUrl = `${url}${sep}token=${encodeURIComponent(playbackToken)}`;
        finalInput =
          input instanceof Request ? new Request(taggedUrl, input) : taggedUrl;
      }

      return originalFetch(finalInput, init);
    };

    // Intercept XMLHttpRequest open to attach playback token
    XMLHttpRequest.prototype.open = function (
      method: string,
      url: string | URL,
      async?: boolean,
      username?: string | null,
      password?: string | null,
    ) {
      let urlStr = url.toString();
      if (
        urlStr.includes("/api/v1/videos/") &&
        !urlStr.includes("X-Amz-Signature") &&
        playbackToken &&
        !urlStr.includes("token=")
      ) {
        const sep = urlStr.includes("?") ? "&" : "?";
        urlStr = `${urlStr}${sep}token=${encodeURIComponent(playbackToken)}`;
      }
      (this as XMLHttpRequest & { _interceptedUrl?: string })._interceptedUrl =
        urlStr;

      return originalXhrOpen.call(
        this,
        method,
        urlStr,
        async ?? true,
        username ?? null,
        password ?? null,
      );
    };

    // Intercept XMLHttpRequest send to hold segment requests when paused or buffer-capped
    XMLHttpRequest.prototype.send = function (
      body?: Document | XMLHttpRequestBodyInit | null,
    ) {
      const urlStr =
        (this as XMLHttpRequest & { _interceptedUrl?: string })
          ._interceptedUrl || "";

      if (shouldHoldRequest(urlStr)) {
        void waitUntilAllowed(urlStr).then(() => {
          if (this.readyState === XMLHttpRequest.OPENED) {
            originalXhrSend.call(this, body);
          }
        });
        return;
      }

      return originalXhrSend.call(this, body);
    };

    const handleResumeEvents = () => {
      releaseHeldRequests();
    };

    videoEl.addEventListener("play", handleResumeEvents);
    videoEl.addEventListener("playing", handleResumeEvents);
    videoEl.addEventListener("seeking", handleResumeEvents);

    return () => {
      window.fetch = originalFetch;
      XMLHttpRequest.prototype.open = originalXhrOpen;
      XMLHttpRequest.prototype.send = originalXhrSend;
      releaseHeldRequests();
      videoEl.removeEventListener("play", handleResumeEvents);
      videoEl.removeEventListener("playing", handleResumeEvents);
      videoEl.removeEventListener("seeking", handleResumeEvents);
    };
  }, [playbackToken, videoUrl]);

  // =========================================================================
  // 2. First-Frame Readiness Tracking
  // =========================================================================
  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl) return;

    const handleFirstFrame = () => {
      setReadyVideoUrl(videoUrl);
      onFirstFrameReady?.();
    };

    if (videoEl.readyState >= 2) {
      handleFirstFrame();
      return;
    }

    videoEl.addEventListener("loadeddata", handleFirstFrame, { once: true });
    videoEl.addEventListener("playing", handleFirstFrame, { once: true });

    // Fallback timeout to prevent infinite spinner on slow networks
    const safetyTimer = setTimeout(() => {
      if (!isPrewarmingRef.current) {
        setReadyVideoUrl(videoUrl);
      }
    }, 8000);

    return () => {
      clearTimeout(safetyTimer);
      videoEl.removeEventListener("loadeddata", handleFirstFrame);
      videoEl.removeEventListener("playing", handleFirstFrame);
    };
  }, [videoUrl, onFirstFrameReady]);

  // =========================================================================
  // 3. Resume Playback vs. Fresh Start Reset
  // Resumes from saved timestamp ONLY when opened from Watch History.
  // Otherwise, starts at 0s and resets any stale watch progress to 0.
  // =========================================================================
  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl || !mediaId) return;

    // Non-history entry: enforce 0s start and reset any old progress in DB
    if (!resumeFromHistory) {
      videoEl.currentTime = 0;

      fetch(`/api/interactions/${mediaId}/watch`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          progressSeconds: 0,
          incrementView: false,
        }),
        keepalive: true,
      }).catch(() => {});

      return;
    }

    // History entry: fetch saved position and seek once metadata is loaded
    let cancelled = false;
    let savedSeconds = 0;
    let hasSeeked = false;

    const applyResumePosition = () => {
      if (cancelled || hasSeeked || savedSeconds <= 5) return;
      if (Number.isFinite(videoEl.duration) && videoEl.duration > 0) {
        if (savedSeconds < videoEl.duration - 10) {
          videoEl.currentTime = savedSeconds;
        }
        hasSeeked = true;
      }
    };

    fetch(`/api/interactions/${mediaId}/watch`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        savedSeconds = Number(data.progressSeconds || 0);
        if (videoEl.readyState >= 1) {
          applyResumePosition();
        }
      })
      .catch(() => {});

    videoEl.addEventListener("loadedmetadata", applyResumePosition);
    return () => {
      cancelled = true;
      videoEl.removeEventListener("loadedmetadata", applyResumePosition);
    };
  }, [mediaId, videoUrl, resumeFromHistory]);

  // =========================================================================
  // 4. Watch History, View Count & Progress Sync (Non-blocking)
  // =========================================================================
  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl || !mediaId) return;

    let hasCountedView = false;
    let lastSavedSecond = 0;
    const endpoint = `/api/interactions/${mediaId}/watch`;

    const sendWatchPayload = (
      progressSeconds: number,
      incrementView: boolean,
      useBeacon = false,
    ) => {
      const payload = JSON.stringify({
        progressSeconds: Math.max(0, Math.floor(progressSeconds)),
        incrementView,
      });

      if (
        useBeacon &&
        typeof navigator !== "undefined" &&
        navigator.sendBeacon
      ) {
        const blob = new Blob([payload], { type: "application/json" });
        navigator.sendBeacon(endpoint, blob);
        return;
      }

      fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
        keepalive: true,
      }).catch(() => {});
    };

    const handlePlaying = () => {
      // Do not register views while player is only prewarming in the background
      if (isPrewarmingRef.current) return;

      if (!hasCountedView) {
        hasCountedView = true;
        lastSavedSecond = Math.floor(videoEl.currentTime);
        sendWatchPayload(lastSavedSecond, true);
      }
    };

    const handleTimeUpdate = () => {
      if (!hasCountedView || isPrewarmingRef.current) return;
      const currentSec = Math.floor(videoEl.currentTime);
      // Persist watch progress every 15 seconds
      if (Math.abs(currentSec - lastSavedSecond) >= 15) {
        lastSavedSecond = currentSec;
        sendWatchPayload(currentSec, false);
      }
    };

    const handlePauseOrHide = () => {
      if (!hasCountedView || isPrewarmingRef.current) return;
      const currentSec = Math.floor(videoEl.currentTime);
      if (currentSec > 0 && currentSec !== lastSavedSecond) {
        lastSavedSecond = currentSec;
        sendWatchPayload(currentSec, false, true);
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        handlePauseOrHide();
      }
    };

    videoEl.addEventListener("playing", handlePlaying);
    videoEl.addEventListener("timeupdate", handleTimeUpdate);
    videoEl.addEventListener("pause", handlePauseOrHide);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("pagehide", handlePauseOrHide);

    return () => {
      videoEl.removeEventListener("playing", handlePlaying);
      videoEl.removeEventListener("timeupdate", handleTimeUpdate);
      videoEl.removeEventListener("pause", handlePauseOrHide);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("pagehide", handlePauseOrHide);
    };
  }, [mediaId]);

  // =========================================================================
  // 5. Seek State Synchronization
  // =========================================================================
  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl) return;

    const onSeeking = () => {
      isSeekingRef.current = true;
    };
    const onSeeked = () => {
      isSeekingRef.current = false;
    };

    videoEl.addEventListener("seeking", onSeeking);
    videoEl.addEventListener("seeked", onSeeked);
    return () => {
      videoEl.removeEventListener("seeking", onSeeking);
      videoEl.removeEventListener("seeked", onSeeked);
    };
  }, []);

  // =========================================================================
  // 6. Deferred Seekbar Storyboard (VTT) Loading
  // =========================================================================
  useEffect(() => {
    if (!storyboardUrl || isPrewarming) return;

    const videoEl = videoRef.current;
    let playDelayTimer: ReturnType<typeof setTimeout> | null = null;

    const allowStoryboard = () => {
      if (playDelayTimer) clearTimeout(playDelayTimer);
      playDelayTimer = setTimeout(() => {
        setUnlockedStoryboard({ sourceUrl: storyboardUrl, ready: true });
      }, 250);
    };

    if (videoEl) {
      if (!videoEl.paused) {
        allowStoryboard();
      } else {
        videoEl.addEventListener("playing", allowStoryboard, { once: true });
      }
    }

    const fallbackTimer = setTimeout(() => {
      setUnlockedStoryboard({ sourceUrl: storyboardUrl, ready: true });
    }, 3500);

    return () => {
      if (playDelayTimer) clearTimeout(playDelayTimer);
      clearTimeout(fallbackTimer);
      if (videoEl) {
        videoEl.removeEventListener("playing", allowStoryboard);
      }
    };
  }, [storyboardUrl, videoUrl, isPrewarming]);

  const canFetchStoryboard = Boolean(
    storyboardUrl &&
    !isPrewarming &&
    unlockedStoryboard?.sourceUrl === storyboardUrl &&
    unlockedStoryboard?.ready,
  );

  // Convert remote VTT file into an in-memory Blob URL to prevent CORS track issues
  useEffect(() => {
    if (!canFetchStoryboard || !storyboardUrl) return;

    const controller = new AbortController();
    let objectUrl: string | null = null;

    fetch(storyboardUrl, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error("Storyboard VTT fetch failed");
        return res.text();
      })
      .then((vttText) => {
        if (controller.signal.aborted) return;
        const blob = new Blob([vttText], { type: "text/vtt" });
        objectUrl = URL.createObjectURL(blob);
        setStoryboardBlob({ sourceUrl: storyboardUrl, blobUrl: objectUrl });
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setStoryboardBlob(null);
        }
      });

    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [canFetchStoryboard, storyboardUrl]);

  const resolvedStoryboardBlobUrl = useMemo(() => {
    if (!canFetchStoryboard || !storyboardUrl) return null;
    return storyboardBlob?.sourceUrl === storyboardUrl
      ? (storyboardBlob.blobUrl ?? null)
      : null;
  }, [canFetchStoryboard, storyboardUrl, storyboardBlob]);

  // =========================================================================
  // 7. Volume Configuration & Autoplay Handling (with Muted Fallback)
  // =========================================================================
  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl) return;

    videoEl.volume = defaultVolume;
    videoEl.muted = !isUserInteracted;

    // Remain paused during background prewarm mode
    if (!autoPlay || isPrewarming) return;

    let hasStarted = false;

    const startPlayback = () => {
      if (hasStarted && !videoEl.paused) return;
      videoEl.muted = !isUserInteracted;
      videoEl.volume = defaultVolume;

      const playPromise = videoEl.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            hasStarted = true;
          })
          .catch((err: unknown) => {
            const errorName =
              err && typeof err === "object" && "name" in err
                ? String((err as { name: string }).name)
                : "";

            if (errorName === "AbortError") return;

            // Browser autoplay policy blocked unmuted playback; retry muted
            videoEl.muted = true;
            videoEl.play().catch(() => {});
          });
      }
    };

    if (videoEl.readyState >= 1) {
      startPlayback();
    }

    videoEl.addEventListener("loadedmetadata", startPlayback, { once: true });
    videoEl.addEventListener("canplay", startPlayback, { once: true });

    return () => {
      videoEl.removeEventListener("loadedmetadata", startPlayback);
      videoEl.removeEventListener("canplay", startPlayback);
    };
  }, [autoPlay, isPrewarming, isUserInteracted, videoUrl, defaultVolume]);

  // =========================================================================
  // 8. Global First-Interaction Audio Unmute Listener
  // =========================================================================
  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl || !autoPlay || isPrewarming) return;

    const unlockAudioOnFirstInteraction = () => {
      if (videoEl.muted) {
        videoEl.muted = false;
        videoEl.volume = defaultVolume;
        if (videoEl.paused) {
          videoEl.play().catch(() => {});
        }
      }
      window.removeEventListener("pointerdown", unlockAudioOnFirstInteraction);
      window.removeEventListener("keydown", unlockAudioOnFirstInteraction);
    };

    window.addEventListener("pointerdown", unlockAudioOnFirstInteraction, {
      once: true,
    });
    window.addEventListener("keydown", unlockAudioOnFirstInteraction, {
      once: true,
    });

    return () => {
      window.removeEventListener("pointerdown", unlockAudioOnFirstInteraction);
      window.removeEventListener("keydown", unlockAudioOnFirstInteraction);
    };
  }, [autoPlay, isPrewarming, videoUrl, defaultVolume]);
  
  // =========================================================================
  // 9. Auto-Rotate Screen to Landscape on Mobile Fullscreen (Android + iOS)
  // =========================================================================
  useEffect(() => {
    const videoEl = videoRef.current as
      | (HTMLVideoElement & {
          webkitEnterFullscreen?: () => void;
        })
      | null;

    const handleFullscreenChange = async () => {
      const orientation = screen.orientation as ScreenOrientation & {
        lock?: (orientation: "landscape" | "portrait") => Promise<void>;
        unlock?: () => void;
      };

      try {
        if (document.fullscreenElement) {
          await orientation?.lock?.("landscape");
        } else {
          orientation?.unlock?.();
        }
      } catch {
        // Fallback for iOS Safari when container fullscreen isn't supported
        if (!document.fullscreenElement && videoEl?.webkitEnterFullscreen) {
          try {
            videoEl.webkitEnterFullscreen();
          } catch {
            // Ignore if user gesture is required
          }
        }
      }
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, []);

  const hlsProps: HlsJsVideoConfigProps = useMemo(
    () => ({
      ref: videoRef,
      src: videoUrl,
      autoPlay: false,
      muted: !isUserInteracted,
      playsInline: true,
      preload: "metadata",
      loop,
      poster: posterUrl,
      crossOrigin: "anonymous",
    }),
    [videoUrl, isUserInteracted, loop, posterUrl],
  );

  return (
    <div
      className={`relative overflow-hidden rounded-lg bg-white dark:bg-black ${className}`}
    >
      <VideoPlayer key={videoUrl}>
        <VideoSkin className="w-full h-full object-contain">
          <HlsJsVideo {...hlsProps}>
            {subtitles.map((sub, index) => (
              <track
                key={`sub-${index}`}
                kind="subtitles"
                src={sub.src}
                srcLang={sub.srcLang}
                label={sub.label}
                default={sub.default}
              />
            ))}

            {resolvedStoryboardBlobUrl && (
              <track
                key={resolvedStoryboardBlobUrl}
                kind="metadata"
                label="thumbnails"
                src={resolvedStoryboardBlobUrl}
                default
              />
            )}
          </HlsJsVideo>
        </VideoSkin>
      </VideoPlayer>

      {/* Smooth loading overlay shown until the first video frame renders */}
      {isInitialBuffering && (
        <div
          className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-black/50 backdrop-blur-[2px] transition-opacity duration-300"
          aria-hidden="true"
        >
          {posterUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={posterUrl}
              alt=""
              className="absolute inset-0 h-full w-full object-cover opacity-40"
            />
          )}
          <div className="relative z-10 flex h-12 w-12 sm:h-16 sm:w-16 md:h-20 md:w-20 items-center justify-center rounded-full bg-black/45 border border-white/25 shadow-2xl backdrop-blur-md">
            <div className="h-5 w-5 sm:h-6 sm:w-6 md:h-8 md:w-8 rounded-full border-2 md:border-3 border-white border-t-transparent animate-spin" />
          </div>
        </div>
      )}
    </div>
  );
}
