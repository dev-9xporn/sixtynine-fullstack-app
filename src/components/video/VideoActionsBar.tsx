"use client";

import { useState, useEffect } from "react";
import { ThumbsUp, Share2, Check, X, Copy, Bookmark } from "lucide-react";
import { formatCompactNumber } from "@/utils/formatNumber";
import { SITE_CONFIG } from "@/constants/siteConfig";
import {
  useInteractionStore,
  type WatchlistVideoItem,
} from "@/store/useInteractionStore";

interface VideoActionsBarProps {
  videoId: string;
  videoTitle: string;
  initialLikes: number;
  watchlistData?: WatchlistVideoItem;
}

function FilledThumbIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M2 20h4V9H2v11zm20-9.5c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L13.17 1 6.59 7.59C6.22 7.95 6 8.45 6 9v9c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-1.5z" />
    </svg>
  );
}

function WhatsAppIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91C2.13 13.66 2.59 15.36 3.45 16.86L2.05 22L7.3 20.62C8.75 21.41 10.38 21.83 12.04 21.83C17.5 21.83 21.95 17.38 21.95 11.92C21.95 9.27 20.92 6.78 19.05 4.91C17.18 3.03 14.69 2 12.04 2ZM12.05 3.67C14.25 3.67 16.31 4.53 17.87 6.09C19.42 7.65 20.28 9.72 20.28 11.92C20.28 16.46 16.58 20.15 12.04 20.15C10.56 20.15 9.11 19.76 7.85 19L7.55 18.83L4.43 19.65L5.26 16.61L5.06 16.29C4.24 15 3.8 13.47 3.8 11.91C3.81 7.37 7.5 3.67 12.05 3.67ZM8.53 7.33C8.37 7.33 8.1 7.39 7.87 7.64C7.65 7.89 7 8.5 7 9.71C7 10.93 7.89 12.1 8 12.27C8.14 12.44 9.76 14.94 12.25 16C12.84 16.27 13.3 16.42 13.66 16.53C14.25 16.72 14.79 16.69 15.22 16.63C15.7 16.56 16.68 16.03 16.89 15.45C17.1 14.87 17.1 14.38 17.04 14.27C16.97 14.17 16.81 14.11 16.56 14C16.31 13.86 15.09 13.26 14.87 13.18C14.64 13.1 14.5 13.06 14.31 13.3C14.15 13.55 13.67 14.11 13.53 14.27C13.38 14.44 13.24 14.46 13 14.34C12.74 14.21 11.94 13.95 11 13.11C10.26 12.45 9.77 11.64 9.62 11.39C9.5 11.15 9.61 11 9.73 10.89C9.84 10.78 10 10.6 10.1 10.45C10.23 10.31 10.27 10.2 10.35 10.04C10.43 9.87 10.39 9.73 10.33 9.61C10.27 9.5 9.77 8.26 9.56 7.77C9.36 7.29 9.16 7.35 9 7.34C8.86 7.34 8.7 7.33 8.53 7.33Z" />
    </svg>
  );
}

function TelegramIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
    </svg>
  );
}

function XIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

function RedditIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M12 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0zm5.01 4.744c.688 0 1.25.561 1.25 1.249a1.25 1.25 0 0 1-2.498.056l-2.597-.547-.8 3.747c1.824.07 3.48.632 4.674 1.488.308-.309.73-.491 1.207-.491.968 0 1.754.786 1.754 1.754 0 .716-.435 1.333-1.01 1.614a3.111 3.111 0 0 1 .042.52c0 2.694-3.13 4.87-7.004 4.87-3.874 0-7.004-2.176-7.004-4.87 0-.183.015-.366.043-.534A1.748 1.748 0 0 1 4.028 12c0-.968.786-1.754 1.754-1.754.463 0 .898.196 1.207.49 1.207-.883 2.878-1.43 4.744-1.487l.885-4.182a.342.342 0 0 1 .14-.197.35.35 0 0 1 .238-.042l2.906.617a1.214 1.214 0 0 1 1.108-.701zM9.25 12C8.561 12 8 12.562 8 13.25c0 .687.561 1.248 1.25 1.248.687 0 1.248-.561 1.248-1.249 0-.688-.561-1.249-1.249-1.249zm5.5 0c-.687 0-1.248.561-1.248 1.25 0 .687.561 1.248 1.249 1.248.688 0 1.249-.561 1.249-1.249 0-.687-.562-1.249-1.25-1.249zm-5.466 3.99a.327.327 0 0 0-.231.094.33.33 0 0 0 0 .463c.842.842 2.484.913 2.961.913.477 0 2.105-.056 2.961-.913a.361.361 0 0 0 .029-.463.33.33 0 0 0-.464 0c-.547.533-1.684.73-2.512.73-.828 0-1.979-.196-2.512-.73a.326.326 0 0 0-.232-.095z" />
    </svg>
  );
}

/**
 * Interactive action bar on the watch page supporting optimistic like toggling,
 * persistent watchlist bookmarking, and a social/copy-link share modal.
 */
export function VideoActionsBar({
  videoId,
  videoTitle,
  initialLikes,
  watchlistData,
}: VideoActionsBarProps) {
  const likedIds = useInteractionStore((s) => s.likedIds);
  const watchlistedIds = useInteractionStore((s) => s.watchlistedIds);
  const likeCountOverrides = useInteractionStore((s) => s.likeCountOverrides);
  const toggleLike = useInteractionStore((s) => s.toggleLike);
  const toggleWatchlist = useInteractionStore((s) => s.toggleWatchlist);
  const hydrateInteractions = useInteractionStore((s) => s.hydrateInteractions);

  const isLiked = likedIds.includes(videoId);
  const isBookmarked = watchlistedIds.includes(videoId);

  const [isLiking, setIsLiking] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [shareUrl, setShareUrl] = useState("");

  useEffect(() => {
    hydrateInteractions();
  }, [hydrateInteractions]);

  useEffect(() => {
    if (!isShareOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsShareOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isShareOpen]);

  // Use the session override if this video was toggled in the current session, otherwise fall back to server initialLikes
  const displayLikes = Math.max(
    0,
    likeCountOverrides[videoId] !== undefined
      ? likeCountOverrides[videoId]
      : initialLikes,
  );

  const handleToggleLike = async () => {
    if (isLiking) return;
    setIsLiking(true);

    try {
      await toggleLike(videoId, displayLikes);
    } finally {
      setIsLiking(false);
    }
  };

  const handleToggleWatchlist = () => {
    toggleWatchlist(videoId, {
      ...watchlistData,
      id: videoId,
      title: videoTitle,
      slug: watchlistData?.slug || "",
      likes: displayLikes,
    });
  };

  const handleOpenShare = () => {
    if (typeof window !== "undefined") {
      setShareUrl(window.location.href);
    }
    setIsShareOpen(true);
  };

  const handleCopyLink = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy URL:", err);
    }
  };

  const siteDomain = SITE_CONFIG.url
    ? SITE_CONFIG.url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")
    : `${SITE_CONFIG.name}.com`;

  const shareText = `${videoTitle} - ${siteDomain}`;
  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedShareText = encodeURIComponent(shareText);

  const socialLinks = [
    {
      name: "WhatsApp",
      href: `https://api.whatsapp.com/send?text=${encodedShareText}%20${encodedUrl}`,
      iconBg:
        "bg-[#25D366]/12 text-[#25D366] group-hover:bg-[#25D366] group-hover:text-white",
      Icon: WhatsAppIcon,
    },
    {
      name: "Telegram",
      href: `https://t.me/share/url?url=${encodedUrl}&text=${encodedShareText}`,
      iconBg:
        "bg-[#229ED9]/12 text-[#229ED9] group-hover:bg-[#229ED9] group-hover:text-white",
      Icon: TelegramIcon,
    },
    {
      name: "X",
      href: `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedShareText}`,
      iconBg:
        "bg-foreground/10 text-foreground group-hover:bg-foreground group-hover:text-background",
      Icon: XIcon,
    },
    {
      name: "Reddit",
      href: `https://www.reddit.com/submit?url=${encodedUrl}&title=${encodedShareText}`,
      iconBg:
        "bg-[#FF4500]/12 text-[#FF4500] group-hover:bg-[#FF4500] group-hover:text-white",
      Icon: RedditIcon,
    },
  ];

  return (
    <>
      {/* Action Buttons Row */}
      <div className="flex shrink-0 items-center gap-2 self-start sm:self-auto">
        <button
          type="button"
          onClick={handleToggleLike}
          aria-pressed={isLiked}
          className="flex cursor-pointer items-center gap-2 rounded-full border border-border/40 bg-muted/80 px-3.5 py-1.5 text-xs font-semibold text-foreground transition-all hover:bg-muted active:scale-95"
        >
          {isLiked ? (
            <FilledThumbIcon className="h-4 w-4 shrink-0 scale-105 text-primary transition-transform" />
          ) : (
            <ThumbsUp
              aria-hidden="true"
              className="h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform"
            />
          )}
          <span>{formatCompactNumber(displayLikes)}</span>
        </button>

        <button
          type="button"
          onClick={handleToggleWatchlist}
          aria-pressed={isBookmarked}
          className={`flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all active:scale-95 ${
            isBookmarked
              ? "border-primary/30 bg-primary/15 text-primary"
              : "border-border/40 bg-muted/80 text-foreground hover:bg-muted"
          }`}
        >
          <Bookmark
            aria-hidden="true"
            className={`h-3.5 w-3.5 shrink-0 ${
              isBookmarked
                ? "fill-primary text-primary"
                : "text-muted-foreground"
            }`}
          />
          <span>{isBookmarked ? "Saved" : "Save"}</span>
        </button>

        <button
          type="button"
          onClick={handleOpenShare}
          className="flex cursor-pointer items-center gap-2 rounded-full border border-border/40 bg-muted/80 px-3.5 py-1.5 text-xs font-semibold text-foreground transition-all hover:bg-muted active:scale-95"
        >
          <Share2
            aria-hidden="true"
            className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
          />
          <span>Share</span>
        </button>
      </div>

      {/* Share Modal Dialog */}
      {isShareOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="share-dialog-title"
          className="animate-in fade-in fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs duration-150"
          onClick={() => setIsShareOpen(false)}
        >
          <div
            className="relative w-full max-w-md space-y-5 rounded-2xl border border-border/60 bg-card p-5 shadow-2xl dark:border-white/10 dark:bg-zinc-900"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <h3
                  id="share-dialog-title"
                  className="text-base font-bold text-foreground"
                >
                  Share
                </h3>
                <p className="line-clamp-1 text-xs text-muted-foreground">
                  {videoTitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsShareOpen(false)}
                className="shrink-0 cursor-pointer rounded-full p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                aria-label="Close share modal"
              >
                <X aria-hidden="true" className="h-4 w-4" />
              </button>
            </div>

            {/* Social Platform Links */}
            <div className="grid grid-cols-4 gap-2">
              {socialLinks.map(({ name, href, iconBg, Icon }) => (
                <a
                  key={name}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex flex-col items-center gap-2 rounded-xl py-1.5 transition-colors"
                >
                  <div
                    className={`flex h-12 w-12 items-center justify-center rounded-full transition-all duration-200 ${iconBg}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="text-xs font-medium text-muted-foreground transition-colors group-hover:text-foreground">
                    {name}
                  </span>
                </a>
              ))}
            </div>

            {/* Direct URL Copy Box */}
            <div className="flex items-center gap-2 rounded-xl border border-border/60 bg-muted/60 p-1.5 pl-3.5 dark:bg-zinc-950">
              <input
                type="text"
                readOnly
                aria-label="Shareable video URL"
                value={shareUrl}
                onFocus={(e) => e.target.select()}
                className="w-full truncate bg-transparent text-xs text-muted-foreground focus:outline-none"
              />
              <button
                type="button"
                onClick={handleCopyLink}
                className={`flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition-all active:scale-95 ${
                  copied
                    ? "bg-emerald-500 text-white"
                    : "bg-primary text-primary-foreground hover:opacity-90"
                }`}
              >
                {copied ? (
                  <>
                    <Check aria-hidden="true" className="h-3.5 w-3.5" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy aria-hidden="true" className="h-3.5 w-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
