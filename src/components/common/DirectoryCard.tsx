"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Film, TrendingUp, Star } from "lucide-react";
import { formatCompactNumber } from "@/utils/formatNumber";
import {
  CategoryCardProps,
  DirectoryCardProps,
  ModelCardProps,
  StudioCardProps,
} from "@/types/directory.types";
import {
  ImagePlaceholder,
  AspectRatioType,
} from "@/components/ui/ImagePlaceholder";
import { sendEntityEvent } from "@/utils/trackEntity";

const ASPECT_CLASSES: Record<string, string> = {
  video: "aspect-video",
  profile: "aspect-[2/3]",
  logo: "aspect-square",
  square: "aspect-square",
  cover: "aspect-[2/1]",
  "header-cover": "aspect-[3/1]",
  portrait: "aspect-[3/4]",
  auto: "aspect-auto",
};

export function DirectoryCard(props: DirectoryCardProps) {
  const {
    id,
    name,
    slug,
    videoCount,
    isTrending,
    isFeatured,
    type,
    aspectRatio,
    priority = false,
    onClick,
  } = props;

  let rawImageUrl = "";
  if (type === "category") rawImageUrl = props.imageUrl || "";
  else if (type === "model") rawImageUrl = props.avatar || "";
  else if (type === "studio") rawImageUrl = props.logo || "";

  const cardId = id || slug;
  const initialSrc = rawImageUrl;

  const [prevPropSrc, setPrevPropSrc] = useState<string>(initialSrc);
  const [imgSrc, setImgSrc] = useState<string>(initialSrc);

  if (prevPropSrc !== initialSrc) {
    setPrevPropSrc(initialSrc);
    setImgSrc(initialSrc);
  }

  const config = {
    category: {
      title: "No Image",
      href: `/videos/category/${encodeURIComponent(slug)}`,
      defaultAspect: "video" as AspectRatioType,
    },
    model: {
      title: "No Avatar",
      href: `/models/${encodeURIComponent(slug)}`,
      defaultAspect: "profile" as AspectRatioType,
    },
    studio: {
      title: "No Logo",
      href: `/studios/${encodeURIComponent(slug)}`,
      defaultAspect: "logo" as AspectRatioType,
    },
  }[type];

  const currentAspect =
    (aspectRatio as AspectRatioType) || config.defaultAspect;
  const aspectClassName =
    ASPECT_CLASSES[currentAspect as string] || "aspect-video";
  const handleClick = () => {
    // 1. Track entity click analytics
    sendEntityEvent(type, slug, "click");

    // 2. Trigger optional parent click handler
    onClick?.();

    // 3. Future ads integration hook (e.g., Popunder or Smartlink)
  };

  return (
    <Link
      onClick={handleClick}
      href={config.href}
      className={`group relative block w-full ${aspectClassName} rounded-xl overflow-hidden cursor-pointer transition-all duration-300 ease-out active:scale-[0.98] border border-border/80 dark:border-white/10 hover:border-primary/80 hover:ring-2 hover:ring-primary/20 shadow-2xs hover:shadow-xl hover:shadow-primary/10`}
      data-card-id={cardId}
    >
      {/* Ambient Glow Background */}
      <div className="absolute inset-0 rounded-xl bg-linear-to-tr from-primary/0 via-primary/0 to-accent/0 blur-md pointer-events-none transition-all duration-500 ease-out group-hover:from-primary/25 group-hover:via-secondary/15 group-hover:to-primary/25 group-hover:opacity-100 opacity-0 z-0" />

      {/* Poster Image OR Placeholder */}
      {imgSrc ? (
        <Image
          src={imgSrc}
          alt={name || "Directory image"}
          fill
          priority={priority}
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
          unoptimized
          onError={() => setImgSrc("")}
          className="object-cover transition-transform duration-700 ease-out group-hover:scale-108"
        />
      ) : (
        <ImagePlaceholder
          label={config.title}
          aspectRatio={currentAspect}
          iconSize={38}
          className="rounded-none border-none bg-muted/90 dark:bg-zinc-900"
        />
      )}

      {/* Dynamic Vignette Gradients */}
      {imgSrc ? (
        <>
          <div className="absolute inset-0 bg-linear-to-t from-black/90 via-black/30 to-transparent opacity-85 group-hover:opacity-95 transition-opacity duration-300 pointer-events-none z-1" />
          <div className="absolute inset-0 bg-linear-to-b from-black/40 via-transparent to-transparent opacity-60 pointer-events-none z-1" />
        </>
      ) : (
        <div className="absolute inset-0 bg-linear-to-t from-background via-background/30 to-transparent dark:from-black dark:via-black/30 opacity-95 transition-opacity duration-300 pointer-events-none z-1" />
      )}

      {/* TOP FEATURED/TRENDING BADGE */}
      {isFeatured && (
        <div className="absolute top-2 right-2 z-10 pointer-events-none">
          <span className="px-2 py-0.5 rounded-md bg-amber-500/90 text-black backdrop-blur-md text-[9px] font-extrabold flex items-center gap-1 shadow-xs tracking-wider uppercase">
            <Star className="w-2.5 h-2.5 fill-current" />
            Featured
          </span>
        </div>
      )}

      {!isFeatured && isTrending && (
        <div className="absolute top-2 right-2 z-10 pointer-events-none">
          <span className="px-2 py-0.5 rounded-md bg-primary/90 text-primary-foreground backdrop-blur-md text-[9px] font-extrabold flex items-center gap-1 shadow-xs tracking-wider uppercase">
            <TrendingUp className="w-2.5 h-2.5" />
            Trending
          </span>
        </div>
      )}

      {/* BOTTOM OVERLAY METADATA */}
      <div className="absolute bottom-0 inset-x-0 p-2 sm:p-2.5 z-10 flex items-center justify-between gap-1.5 transition-transform duration-300 ease-out group-hover:translate-y-0.5">
        <h2
          className={`text-xs sm:text-sm font-bold line-clamp-1 leading-tight tracking-tight drop-shadow-xs group-hover:text-primary transition-colors duration-200 min-w-0 ${
            imgSrc ? "text-white" : "text-foreground dark:text-white"
          }`}
        >
          {name}
        </h2>

        <span
          className={`flex items-center gap-1 backdrop-blur-md px-1.5 py-0.5 rounded-md text-[10px] sm:text-xs font-semibold shrink-0 ${
            imgSrc
              ? "bg-black/40 border border-white/10 text-white/90"
              : "bg-muted/90 dark:bg-white/10 border border-border/50 dark:border-white/10 text-foreground dark:text-white/90"
          }`}
        >
          <Film className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-primary shrink-0" />
          <span>{formatCompactNumber(videoCount)}</span>
        </span>
      </div>
    </Link>
  );
}

// =========================================================================
// 🎯 TYPED WRAPPERS WITH CLEAN DEFAULT ASPECT RATIOS
// =========================================================================

export function CategoryCard(props: Omit<CategoryCardProps, "type">) {
  return <DirectoryCard type="category" aspectRatio="video" {...props} />;
}

export function ModelCard(props: Omit<ModelCardProps, "type">) {
  return <DirectoryCard type="model" aspectRatio="profile" {...props} />;
}

export function StudioCard(props: Omit<StudioCardProps, "type">) {
  return <DirectoryCard type="studio" aspectRatio="logo" {...props} />;
}
