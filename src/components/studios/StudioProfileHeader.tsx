import Image from "next/image";
import { Globe, Film } from "lucide-react";
import { formatCompactNumber } from "@/utils/formatNumber";
import { ImagePlaceholder } from "@/components/ui/ImagePlaceholder";
import type { StudioProfileHeaderProps } from "@/types/studio.type";

/**
 * Responsive hero banner for an individual studio channel page.
 * Ensures a single semantic `<h1>` exists in the DOM for SEO heading hierarchy.
 */
export function StudioProfileHeader({ studio }: StudioProfileHeaderProps) {
  // Generate dynamic brand monogram initial fallback (e.g., "Studio" -> "S")
  const brandInitial = studio.name ? studio.name.charAt(0).toUpperCase() : "S";

  // Cover banner element with 3:1 aspect ratio
  const coverImageContent = studio.media?.coverImage?.url ? (
    <Image
      src={studio.media.coverImage.url}
      alt={`${studio.name} Cover`}
      fill
      priority
      sizes="100vw"
      className="rounded-[inherit] object-cover object-center"
    />
  ) : (
    <ImagePlaceholder
      aspectRatio="header-cover"
      iconSize={48}
      label="No Cover Image"
      className="h-full w-full rounded-[inherit] border-none bg-muted text-muted-foreground/90 dark:bg-zinc-900"
    />
  );

  // Square 1:1 studio logo element
  const logoImageContent = studio.media?.logo?.url ? (
    <Image
      src={studio.media.logo.url}
      alt={`${studio.name} Logo`}
      fill
      sizes="(max-width: 640px) 80px, 176px"
      className="object-cover"
    />
  ) : (
    <ImagePlaceholder
      aspectRatio="square"
      iconSize={36}
      label={brandInitial}
      className="h-full w-full rounded-[inherit] border-none bg-muted font-black text-primary dark:bg-zinc-950"
    />
  );

  // Shared metadata badges renderer for total videos and visibility status
  const renderBadges = (isDesktop = false) => (
    <div
      className={`flex flex-wrap items-center gap-2.5 ${
        isDesktop ? "text-xs text-zinc-100 md:text-sm" : "text-foreground"
      }`}
    >
      {typeof studio.totalVideos === "number" && (
        <div
          className={`flex items-center gap-1.5 ${
            isDesktop
              ? "rounded-lg border border-white/20 bg-black/50 px-3 py-1.5 shadow-xs backdrop-blur-md"
              : "bg-transparent px-1.5 py-0.5 text-[10px] font-medium sm:text-[11px]"
          }`}
        >
          <Film
            aria-hidden="true"
            className={`${
              isDesktop ? "h-4 w-4" : "h-3 w-3"
            } shrink-0 text-primary`}
          />
          <span>{formatCompactNumber(studio.totalVideos)} Videos</span>
        </div>
      )}

      {studio.isPublic !== undefined && (
        <div
          className={`flex items-center gap-1.5 ${
            isDesktop
              ? "rounded-lg border border-white/20 bg-black/50 px-3 py-1.5 shadow-xs backdrop-blur-md"
              : "bg-transparent px-1.5 py-0.5 text-[10px] font-medium sm:text-[11px]"
          }`}
        >
          <Globe
            aria-hidden="true"
            className={`${
              isDesktop ? "h-4 w-4" : "h-3 w-3"
            } shrink-0 text-primary`}
          />
          <span>{studio.isPublic ? "Public Studio" : "Private Studio"}</span>
        </div>
      )}
    </div>
  );

  return (
    <section
      aria-label={`${studio.name} Studio Profile`}
      className="relative w-full transform-gpu overflow-hidden rounded-xl bg-transparent shadow-none ring-0 ring-border/50 transition-colors duration-200 md:bg-background md:shadow-xl md:ring-1 dark:ring-white/10 dark:md:shadow-black/60"
    >
      {/* Mobile & Tablet Hybrid Layout */}
      <div className="relative flex w-full flex-col bg-transparent md:hidden">
        <div className="relative aspect-3/1 w-full overflow-hidden rounded-xl border border-border/40 bg-muted dark:border-border/20 dark:bg-zinc-900">
          <div className="absolute inset-0 transform-gpu overflow-hidden rounded-xl">
            {coverImageContent}
          </div>
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-linear-to-t from-black/40 to-transparent dark:from-black/60" />
        </div>

        <div className="relative flex flex-col space-y-3 bg-transparent px-2 pt-2 pb-3 sm:px-3">
          <div className="relative z-10 -mt-10 flex items-start gap-3.5 sm:-mt-14 sm:gap-4">
            <div className="relative flex aspect-square w-20 shrink-0 transform-gpu items-center justify-center overflow-hidden rounded-xl border-2 border-primary bg-background shadow-xl sm:w-24 dark:bg-zinc-900 dark:shadow-2xl">
              {logoImageContent}
            </div>

            <div className="flex min-w-0 flex-1 flex-col space-y-1.5 pt-10 sm:pt-14">
              {/* Visual heading on mobile; semantic <h1> is rendered once in desktop block to avoid duplicate H1s */}
              <p
                aria-hidden="true"
                className="truncate text-xl leading-tight font-black tracking-tight text-foreground drop-shadow-xs sm:text-2xl"
              >
                {studio.name}
              </p>
              {renderBadges(false)}
            </div>
          </div>

          {studio.description && (
            <div className="flex min-w-0 flex-col space-y-1 pt-0.5">
              <p className="line-clamp-2 text-[11px] leading-relaxed font-normal text-muted-foreground sm:line-clamp-3 sm:text-xs">
                {studio.description}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Desktop Hero Banner Layout */}
      <div className="relative hidden w-full transform-gpu items-end overflow-hidden rounded-[inherit] bg-muted md:flex md:h-80 lg:h-96 xl:h-104 dark:bg-zinc-900">
        <div className="absolute inset-0 transform-gpu overflow-hidden rounded-[inherit]">
          {coverImageContent}
        </div>

        <div className="pointer-events-none absolute inset-0 rounded-[inherit] bg-linear-to-t from-black/70 via-black/30 to-transparent dark:from-black/85 dark:via-black/45" />

        <div className="absolute inset-x-0 bottom-0 z-10 flex flex-row items-end gap-6 p-6 md:p-8 lg:gap-8 lg:p-10">
          <div className="relative mb-1 flex aspect-square shrink-0 transform-gpu items-center justify-center overflow-hidden rounded-2xl border-3 border-primary bg-background shadow-2xl md:h-36 md:w-36 lg:h-40 lg:w-40 xl:h-44 xl:w-44 dark:bg-zinc-900">
            {logoImageContent}
          </div>

          <div className="flex min-w-0 flex-1 flex-col space-y-2 pb-1 text-left lg:space-y-2.5">
            <h1 className="truncate text-2xl leading-snug font-extrabold tracking-tight text-white drop-shadow-md md:text-3xl lg:text-4xl">
              {studio.name}
            </h1>

            {studio.description && (
              <p className="line-clamp-2 max-w-2xl text-sm leading-relaxed font-normal text-zinc-100 drop-shadow-xs md:text-base">
                {studio.description}
              </p>
            )}

            {renderBadges(true)}
          </div>
        </div>
      </div>
    </section>
  );
}