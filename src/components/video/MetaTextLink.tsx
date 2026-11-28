"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";

export interface MetaTextLinkProps {
  href: string;
  label: string;
  className?: string;
  showComma?: boolean;
}

/**
 * Interactive metadata chip link (studio or performer) embedded inside clickable video cards.
 * Uses a span with `role="link"` and `data-meta-link="true"` to avoid invalid nested `<a>` tags
 * while preventing parent card click/analytics propagation.
 */
export default function MetaTextLink({
  href,
  label,
  className,
  showComma = false,
}: MetaTextLinkProps) {
  const router = useRouter();

  const handleNavigation = (
    e: React.MouseEvent<HTMLSpanElement> | React.KeyboardEvent<HTMLSpanElement>,
  ) => {
    e.stopPropagation();
    e.preventDefault();
    router.push(href);
  };

  return (
    <span
      role="link"
      tabIndex={0}
      data-meta-link="true"
      aria-label={label}
      onClick={handleNavigation}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          handleNavigation(e);
        }
      }}
      className={cn(
        "inline-flex cursor-pointer items-center rounded-md px-2 py-0.5 text-[10px] font-semibold tracking-wide transition-all duration-200 select-none",
        "bg-muted/80 text-muted-foreground hover:bg-primary/15 hover:text-primary",
        "dark:bg-zinc-800/80 dark:text-zinc-300 dark:hover:bg-primary/25 dark:hover:text-primary",
        "border border-border/50 active:scale-95 dark:border-white/10",
        "focus-visible:ring-1 focus-visible:ring-primary focus-visible:outline-none",
        className,
      )}
    >
      <span>{label}</span>
      {showComma && <span className="ml-0.5 opacity-60">,</span>}
    </span>
  );
}
