"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Eye,
  Calendar,
  ShieldCheck,
  Clapperboard,
  Tags,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { formatCompactNumber } from "@/utils/formatNumber";
import { formatDate } from "@/utils/formatDate";
import { VideoActionsBar } from "./VideoActionsBar";
import type { IVideoDetails } from "@/types/video.types";

interface VideoDetailsMetaSectionProps {
  media: IVideoDetails;
}

function getInitials(name: string): string {
  if (!name) return "M";
  const parts = name.trim().split(" ");
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/**
 * Watch-page metadata block rendering the primary `<h1>` title, view/date metrics,
 * interactive action bar, studio/model profile links, collapsible description, and category pills.
 */
export function VideoDetailsMetaSection({
  media,
}: VideoDetailsMetaSectionProps) {
  const [isDescriptionExpanded, setIsDescriptionExpanded] = useState(false);

  const cleanDescription =
    typeof media.description === "string" ? media.description.trim() : "";
  const hasDescription = cleanDescription.length > 0;

  const isLongDescription =
    cleanDescription.length > 180 ||
    (cleanDescription.match(/\n/g)?.length ?? 0) >= 2;

  const hasCategories = Boolean(media.category && media.category.length > 0);
  const showBottomBox = hasDescription || hasCategories;

  const releaseDateString = formatDate(media.releaseDate, {
    formatStyle: "medium",
  });
  const isoReleaseDate = media.releaseDate
    ? new Date(media.releaseDate).toISOString()
    : undefined;

  return (
    <div className="w-full min-w-0 space-y-3 pt-1">
      {/* Primary Watch Page Heading */}
      <h1 className="wrap-break-word text-base leading-snug font-bold tracking-tight text-foreground sm:text-lg md:text-xl">
        {media.title}
      </h1>

      {/* Metrics & Action Controls Bar */}
      <div className="flex flex-col justify-between gap-3 border-b border-border/40 pb-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs font-medium text-muted-foreground">
          {media.isFeatured && (
            <span className="flex items-center gap-1 rounded-md border border-amber-500/20 bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold tracking-wider text-amber-500 uppercase shadow-2xs">
              <ShieldCheck aria-hidden="true" className="h-3 w-3" /> Featured
            </span>
          )}

          <div className="flex items-center gap-1.5">
            <Eye aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-primary" />
            <span>{formatCompactNumber(media.views || 0)} views</span>
          </div>

          {releaseDateString && <span aria-hidden="true">&bull;</span>}

          {releaseDateString && (
            <div className="flex items-center gap-1.5">
              <Calendar aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
              <time dateTime={isoReleaseDate}>{releaseDateString}</time>
            </div>
          )}
        </div>

        {/* Interactive Like, Watchlist & Share Controls */}
        <VideoActionsBar
          videoId={media.id}
          videoTitle={media.title}
          initialLikes={media.likes || 0}
          watchlistData={{
            id: media.id,
            title: media.title,
            slug: media.slug,
            thumbnailUrl: media.thumbnailUrl,
            duration: String(media.duration ?? ""),
            quality: Array.isArray(media.quality)
              ? media.quality[0]
              : media.quality,
            views: media.views,
            likes: media.likes,
            studios: media.studios,
            models: media.models,
          }}
        />
      </div>

      {/* Linked Studios & Performers */}
      {(media.studios?.length > 0 || media.models?.length > 0) && (
        <div className="flex flex-wrap items-center gap-2 py-1">
          {media.studios?.map((studio) => (
            <Link
              key={studio.id}
              href={`/studios/${studio.slug || studio.id}`}
              className="group flex shrink-0 items-center gap-2 rounded-xl border border-border/40 bg-card/60 px-3 py-1.5 transition-all hover:border-primary/50"
            >
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
                <Clapperboard aria-hidden="true" className="h-3.5 w-3.5" />
              </div>
              <div className="flex flex-col">
                <span className="text-xs leading-none font-bold text-primary group-hover:underline">
                  {studio.name}
                </span>
                <span className="mt-0.5 text-[9px] font-medium text-muted-foreground">
                  Studio
                </span>
              </div>
            </Link>
          ))}

          {media.studios?.length > 0 && media.models?.length > 0 && (
            <div
              aria-hidden="true"
              className="mx-1 hidden h-5 w-px bg-border/60 sm:block"
            />
          )}

          {media.models?.map((model) => (
            <Link
              key={model.id}
              href={`/models/${model.slug || model.id}`}
              className="group flex shrink-0 items-center gap-2 rounded-xl border border-border/40 bg-card/60 px-3 py-1.5 transition-all hover:border-primary/50"
            >
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-primary/80 to-amber-500/80 text-[10px] font-bold text-white shadow-xs">
                {getInitials(model.name)}
              </div>
              <div className="flex flex-col">
                <span className="text-xs leading-none font-bold text-foreground transition-colors group-hover:text-primary">
                  {model.name}
                </span>
                <span className="mt-0.5 text-[9px] font-medium text-muted-foreground">
                  Model
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Collapsible Description & Category Links Box */}
      {showBottomBox && (
        <div className="space-y-3 rounded-2xl border border-border/30 bg-card/30 p-4 text-xs sm:text-sm">
          {hasDescription && (
            <div className="space-y-1.5">
              <p
                className={`wrap-break-word whitespace-pre-line leading-relaxed text-muted-foreground/90 ${
                  !isDescriptionExpanded && isLongDescription
                    ? "line-clamp-3"
                    : ""
                }`}
              >
                {cleanDescription}
              </p>

              {isLongDescription && (
                <button
                  type="button"
                  onClick={() => setIsDescriptionExpanded((prev) => !prev)}
                  className="inline-flex cursor-pointer items-center gap-1 pt-0.5 text-xs font-semibold text-primary hover:underline"
                >
                  {isDescriptionExpanded ? (
                    <>
                      <span>Show less</span>
                      <ChevronUp aria-hidden="true" className="h-3.5 w-3.5" />
                    </>
                  ) : (
                    <>
                      <span>Show more</span>
                      <ChevronDown aria-hidden="true" className="h-3.5 w-3.5" />
                    </>
                  )}
                </button>
              )}
            </div>
          )}

          {hasCategories && (
            <div
              className={`flex flex-wrap items-center gap-2 ${
                hasDescription ? "border-t border-border/20 pt-3" : ""
              }`}
            >
              <span className="mr-1 flex items-center gap-1 text-xs font-semibold text-muted-foreground">
                <Tags aria-hidden="true" className="h-3.5 w-3.5 text-primary" />{" "}
                Categories:
              </span>
              {media.category.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/videos/category/${cat.slug || cat.id}`}
                  className="rounded-lg border border-border/40 bg-muted/60 px-2.5 py-1 text-xs font-medium text-foreground transition-all hover:bg-primary/10 hover:text-primary"
                >
                  {cat.name}
                </Link>
              ))}
            </div> 
          )}
        </div>
      )}
    </div>
  );
}