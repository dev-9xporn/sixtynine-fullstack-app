"use client";

import React from "react";
import { ImageOff } from "lucide-react";
import { cn } from "@/lib/utils"; // Shadcn UI default cn utility (clsx + tailwind-merge)

// 🎯 Supported Standard Aspect Ratios
export type AspectRatioType =
  | "video" // 16:9 (Standard Grid Video Thumbnail)
  | "profile" // 2:3 (Model / Person Profile)
  | "cover" // 2:1 (Category / Playlist Cover)
  | "header-cover" // 3:1 (Wide Header / Banner Cover)
  | "square" // 1:1 (Alias for logo)
  | "portrait" // 3:4
  | "auto"
  | (string & {}); // Flexible custom fallback (e.g. "aspect-[4/3]")

const ASPECT_RATIO_MAP: Record<string, string> = {
  video: "aspect-video", // 16:9
  profile: "aspect-[2/3]", // 2:3
  cover: "aspect-[2/1]", // 2:1
  logo: "aspect-square", // 1:1
  "header-cover": "aspect-[3/1]", // 3:1
  square: "aspect-square", // 1:1
  portrait: "aspect-[3/4]", // 3:4
  auto: "aspect-auto",
};

export interface ImagePlaceholderProps {
  /**
   * Aspect ratio choice ("video", "profile", "cover", "logo", "header-cover", etc.) or custom class
   * Now safely supports null / undefined values
   * @default "video" (16:9 Ratio)
   */
  aspectRatio?: AspectRatioType | null;
  /**
   * Icon Size in pixels
   * @default 32
   */
  iconSize?: number;
  /**
   * Custom Label Text under the icon
   */
  label?: string;
  /**
   * Additional Tailwind Classes for Outer Container
   */
  className?: string;
  /**
   * Additional Tailwind Classes for Icon
   */
  iconClassName?: string;
}

export function ImagePlaceholder({
  aspectRatio = "video",
  iconSize = 32,
  label,
  className,
  iconClassName,
}: ImagePlaceholderProps) {
  // 🎯 Null & Empty String Protection Fallback
  const safeAspectRatio = aspectRatio || "video";

  // Check if mapped ratio exists, else fallback to custom aspect class
  const selectedRatioClass =
    ASPECT_RATIO_MAP[safeAspectRatio] ||
    (safeAspectRatio.startsWith("aspect-")
      ? safeAspectRatio
      : `aspect-[${safeAspectRatio}]`);

  return (
    <div
      className={cn(
        "relative flex w-full flex-col items-center justify-center overflow-hidden rounded-lg border border-border/50 bg-muted/60 select-none text-muted-foreground transition-colors duration-200 dark:bg-muted/40",
        selectedRatioClass,
        className
      )}
    >
      {/* Subtle Background Pattern / Ambient Accent Layer */}
      <div className="pointer-events-none absolute inset-0 bg-linear-to-br from-primary/5 via-transparent to-secondary/5" />

      {/* Center Icon & Optional Label */}
      <div className="relative z-10 flex flex-col items-center justify-center gap-1.5 p-2 text-center">
        <ImageOff
          size={iconSize}
          strokeWidth={1.5}
          className={cn(
            "text-muted-foreground/60 transition-transform duration-300 group-hover:scale-110",
            iconClassName
          )}
        />
        {label && (
          <span className="line-clamp-1 text-[11px] font-medium tracking-wide text-muted-foreground/80">
            {label}
          </span>
        )}
      </div>
    </div>
  );
}