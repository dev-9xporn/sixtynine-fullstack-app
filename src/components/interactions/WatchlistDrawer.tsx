"use client";

import Link from "next/link";
import Image from "next/image";
import { Bookmark, Trash2, Play, X, Eye, Clapperboard } from "lucide-react";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { useInteractionStore } from "@/store/useInteractionStore";
import { formatCompactNumber } from "@/utils/formatNumber";

/**
 * Slide-over right drawer displaying the visitor's saved watchlist items
 * with quick playback links and one-click item removal.
 */
export function WatchlistDrawer() {
  const watchlistItems = useInteractionStore((s) => s.watchlistItems);
  const removeFromWatchlist = useInteractionStore((s) => s.removeFromWatchlist);

  return (
    <Drawer direction="right">
      <DrawerTrigger asChild>
        <button
          type="button"
          className="flex cursor-pointer items-center justify-center rounded-md p-2 text-zinc-700 transition-colors hover:bg-muted dark:text-zinc-200"
          aria-label="Open Watchlist"
          title="Watchlist"
        >
          <Bookmark className="h-5 w-5" />
        </button>
      </DrawerTrigger>

      <DrawerContent className="flex h-full w-[88vw]! max-w-96! flex-col rounded-none! border-l border-navbar-border bg-navbar-bg! supports-backdrop-filter:backdrop-blur-none! dark:border-navbar-border dark:bg-navbar-bg!">
        {/* Fixed Header */}
        <DrawerHeader className="flex h-16 shrink-0 flex-row items-center justify-between border-b border-navbar-border px-4 sm:px-5">
          <div className="flex items-center gap-2.5">
            <Bookmark className="h-5 w-5 fill-primary/15 text-primary" />
            <DrawerTitle className="text-base font-bold text-foreground">
              Watchlist
              {watchlistItems.length > 0 && (
                <span className="ml-2 rounded-md bg-muted px-1.5 py-0.5 font-mono text-xs font-medium text-muted-foreground">
                  {watchlistItems.length}
                </span>
              )}
            </DrawerTitle>
          </div>

          <DrawerClose asChild>
            <button
              type="button"
              className="cursor-pointer rounded-md p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              aria-label="Close Watchlist"
            >
              <X className="h-5 w-5" />
            </button>
          </DrawerClose>
        </DrawerHeader>

        {/* Scrollable Saved Videos Area */}
        <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto p-3 sm:p-4">
          {watchlistItems.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center px-6 py-12 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-muted">
                <Bookmark className="h-5 w-5 text-muted-foreground" />
              </div>
              <p className="text-sm font-semibold text-foreground">
                Your watchlist is empty
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Save videos by clicking the bookmark icon on any video card to
                watch them later.
              </p>
            </div>
          ) : (
            watchlistItems.map((video) => {
              const primaryStudio = video.studios?.[0]?.name;

              return (
                <div
                  key={video.id}
                  className="group relative flex items-center gap-3 rounded-xl border border-border/50 bg-background/50 p-2 transition-colors hover:bg-muted/60"
                >
                  {/* Thumbnail with auto-close on navigation */}
                  <DrawerClose asChild>
                    <Link
                      href={`/watch/${video.slug}`}
                      className="relative aspect-video w-28 shrink-0 overflow-hidden rounded-lg bg-muted"
                    >
                      {video.thumbnailUrl ? (
                        <Image
                          src={video.thumbnailUrl}
                          alt={video.title}
                          fill
                          sizes="112px"
                          className="object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center">
                          <Play className="h-4 w-4 text-muted-foreground" />
                        </div>
                      )}

                      {video.duration && (
                        <span className="absolute right-1 bottom-1 rounded bg-black/80 px-1.5 py-0.5 font-mono text-[10px] leading-none text-white">
                          {video.duration}
                        </span>
                      )}
                    </Link>
                  </DrawerClose>

                  {/* Title & Metadata */}
                  <div className="min-w-0 flex-1 pr-1">
                    <DrawerClose asChild>
                      <Link
                        href={`/watch/${video.slug}`}
                        className="line-clamp-2 block text-xs leading-snug font-semibold text-foreground transition-colors group-hover:text-primary sm:text-[13px]"
                      >
                        {video.title}
                      </Link>
                    </DrawerClose>

                    <div className="mt-1.5 flex items-center gap-2 text-[10px] text-muted-foreground">
                      {primaryStudio && (
                        <span className="inline-flex max-w-24 items-center gap-1 truncate">
                          <Clapperboard className="h-2.5 w-2.5 shrink-0 text-primary" />
                          <span className="truncate">{primaryStudio}</span>
                        </span>
                      )}
                      {typeof video.views === "number" && (
                        <span className="inline-flex shrink-0 items-center gap-1 font-mono">
                          <Eye className="h-2.5 w-2.5 text-primary/70" />
                          {formatCompactNumber(video.views)}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Remove Button */}
                  <button
                    type="button"
                    onClick={() => removeFromWatchlist(video.id)}
                    className="shrink-0 cursor-pointer rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                    aria-label="Remove from watchlist"
                    title="Remove"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </DrawerContent>
    </Drawer>
  );
}
