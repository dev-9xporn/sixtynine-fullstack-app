import Image from "next/image";
import { Calendar, Globe, Film } from "lucide-react";
import { formatCompactNumber } from "@/utils/formatNumber";
import type { ModelProfileHeaderProps } from "@/types/model.types";
import { formatDate } from "@/utils/formatDate";
import { ImagePlaceholder } from "@/components/ui/ImagePlaceholder";

/**
 * Responsive hero banner for a model profile page.
 * Ensures a single semantic `<h1>` exists in the DOM for SEO heading hierarchy.
 */
export function ModelProfileHeader({ model }: ModelProfileHeaderProps) {
  const formattedDob = formatDate(model.dateOfBirth);

  // Shared cover banner element with top-center focal point
  const coverImageContent = model.media?.coverImage?.url ? (
    <Image
      src={model.media.coverImage.url}
      alt={`${model.name} Cover`}
      fill
      priority
      quality={90}
      sizes="100vw"
      className="rounded-[inherit] object-cover object-[50%_20%]"
    />
  ) : (
    <ImagePlaceholder
      aspectRatio="header-cover"
      iconSize={48}
      label="No Cover Image"
      className="h-full w-full rounded-[inherit] border-none bg-muted text-muted-foreground/90 dark:bg-zinc-900"
    />
  );

  // Shared portrait avatar element
  const avatarImageContent = model.media?.avatar?.url ? (
    <Image
      src={model.media.avatar.url}
      alt={`${model.name} Avatar`}
      fill
      priority
      quality={90}
      sizes="(max-width: 640px) 96px, (max-width: 1024px) 112px, 224px"
      className="object-cover object-top"
    />
  ) : (
    <ImagePlaceholder
      aspectRatio="profile"
      iconSize={36}
      label="No Avatar"
      className="h-full w-full rounded-[inherit] border-none bg-muted dark:bg-zinc-950"
    />
  );

  // Shared metadata badges renderer
  const renderBadges = (isDesktop = false) => (
    <div
      className={`flex flex-wrap items-center gap-2 sm:gap-2.5 ${
        isDesktop ? "text-xs text-zinc-100 md:text-sm" : "text-foreground"
      }`}
    >
      {model.knownFor && (
        <span
          className={`shrink-0 font-bold tracking-wider uppercase ${
            isDesktop
              ? "rounded-lg border border-white/20 bg-black/50 px-3 py-1.5 text-xs text-white shadow-xs backdrop-blur-md md:border-primary/50 md:bg-primary/30"
              : "rounded-full border border-primary/40 bg-primary/20 px-2 py-0.5 text-[9px] text-primary sm:text-[10px]"
          }`}
        >
          {model.knownFor}
        </span>
      )}

      {formattedDob && (
        <div
          className={`flex items-center gap-1.5 ${
            isDesktop
              ? "rounded-lg border border-white/20 bg-black/50 px-3 py-1.5 shadow-xs backdrop-blur-md"
              : "bg-transparent px-1.5 py-0.5 text-[10px] font-medium sm:text-[11px]"
          }`}
        >
          <Calendar
            aria-hidden="true"
            className={`${
              isDesktop ? "h-4 w-4" : "h-3 w-3"
            } shrink-0 text-primary`}
          />
          <span>{isDesktop ? `Born: ${formattedDob}` : formattedDob}</span>
        </div>
      )}

      {model.origin && (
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
          <span>{model.origin}</span>
        </div>
      )}

      {typeof model.totalVideos === "number" && (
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
          <span>{formatCompactNumber(model.totalVideos)} Videos</span>
        </div>
      )}
    </div>
  );

  return (
    <section
      aria-label={`${model.name} Profile`}
      className="relative w-full transform-gpu overflow-hidden rounded-xl bg-transparent shadow-none ring-0 ring-border/50 transition-colors duration-200 md:bg-background md:shadow-xl md:ring-1 dark:ring-white/10 dark:md:shadow-black/60"
    >
      {/* Mobile & Tablet Hybrid Layout */}
      <div className="relative flex w-full flex-col bg-transparent md:hidden">
        <div className="relative aspect-2/1 w-full overflow-hidden rounded-xl border border-border/40 bg-muted sm:aspect-2.5/1 dark:border-border/20 dark:bg-zinc-900">
          <div className="absolute inset-0 transform-gpu overflow-hidden rounded-xl">
            {coverImageContent}
          </div>
          <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/45 via-transparent to-transparent" />
        </div>

        <div className="relative flex flex-col space-y-3 bg-transparent px-2 pt-2 pb-3 sm:px-3">
          <div className="relative z-10 -mt-12 flex items-start gap-3.5 sm:-mt-16 sm:gap-4">
            <div className="relative flex aspect-2/3 w-24 shrink-0 transform-gpu items-center justify-center overflow-hidden rounded-xl border-2 border-primary bg-background shadow-xl sm:w-28 dark:bg-zinc-900 dark:shadow-2xl">
              {avatarImageContent}
            </div>

            <div className="flex min-w-0 flex-1 flex-col space-y-1.5 pt-12 sm:pt-16">
              {/* Visual heading on mobile; semantic <h1> is rendered once in desktop block to avoid duplicate H1s */}
              <p
                aria-hidden="true"
                className="truncate text-xl leading-tight font-black tracking-tight text-foreground drop-shadow-xs sm:text-2xl"
              >
                {model.name}
              </p>
              {renderBadges(false)}
            </div>
          </div>

          {model.bio && (
            <div className="flex min-w-0 flex-col space-y-1 pt-0.5">
              <p className="line-clamp-2 text-[11px] leading-relaxed font-normal text-muted-foreground sm:line-clamp-3 sm:text-xs">
                {model.bio}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Desktop Hero Banner Layout */}
      <div className="relative hidden w-full transform-gpu items-end overflow-hidden rounded-[inherit] bg-muted md:flex md:h-96 lg:h-112 xl:h-120 dark:bg-zinc-900">
        <div className="absolute inset-0 transform-gpu overflow-hidden rounded-[inherit]">
          {coverImageContent}
        </div>

        {/* Bottom gradient overlay preserving upper image clarity while ensuring text contrast */}
        <div className="pointer-events-none absolute inset-0 rounded-[inherit] bg-linear-to-t from-black/85 via-black/30 to-transparent dark:from-black/90 dark:via-black/40" />

        <div className="absolute inset-x-0 bottom-0 z-10 flex flex-row items-end gap-6 p-6 md:p-8 lg:gap-8 lg:p-10">
          <div className="relative mb-1 flex aspect-2/3 shrink-0 transform-gpu items-center justify-center overflow-hidden rounded-2xl border-3 border-primary bg-background shadow-2xl md:w-44 lg:w-50 xl:w-56 dark:bg-zinc-900">
            {avatarImageContent}
          </div>

          <div className="flex min-w-0 flex-1 flex-col space-y-2 pb-1 text-left lg:space-y-2.5">
            <h1 className="truncate text-2xl leading-snug font-extrabold tracking-tight text-white drop-shadow-md md:text-3xl lg:text-4xl">
              {model.name}
            </h1>

            {model.bio && (
              <p className="line-clamp-2 max-w-2xl text-sm leading-relaxed font-normal text-zinc-100 drop-shadow-xs md:text-base">
                {model.bio}
              </p>
            )}

            {renderBadges(true)}
          </div>
        </div>
      </div>
    </section>
  );
}