"use client";

import Link from "next/link";
import { DotLottieReact } from "@lottiefiles/dotlottie-react";
import { Button } from "@/components/ui/button";

interface EmptyStateProps {
  animationSrc?: string; // e.g. "/animations/falling-popcorn.lottie"
  title?: string;
  description?: string;
  showAction?: boolean;
  actionLabel?: string;
  actionHref?: string;
  onActionClick?: () => void;
}

/**
 * Reusable empty-state card displaying a Lottie animation,
 * descriptive message, and an optional navigation or callback action.
 */
export function EmptyState({
  animationSrc = "/animations/falling-popcorn.lottie",
  title = "No videos found",
  description = "We couldn't find any videos matching your criteria. Try exploring other categories or check back later.",
  showAction = false,
  actionLabel = "Back to Home",
  actionHref = "/",
  onActionClick,
}: EmptyStateProps) {
  return (
    <div className="my-6 flex flex-col items-center justify-center space-y-4 rounded-xl border border-border/40 bg-card px-4 py-16 text-center shadow-xs dark:bg-muted/20">
      {/* Lottie Animation Container */}
      {animationSrc && (
        <div className="relative flex aspect-square w-full max-w-48 items-center justify-center sm:max-w-56">
          <DotLottieReact
            src={animationSrc}
            loop
            autoplay
            style={{ width: "100%", height: "100%" }}
          />
        </div>
      )}

      {/* Heading & Description */}
      <div className="mx-auto max-w-sm space-y-1.5">
        <h3 className="text-base font-bold text-foreground sm:text-lg">
          {title}
        </h3>
        <p className="text-xs leading-relaxed text-muted-foreground/80 sm:text-sm">
          {description}
        </p>
      </div>

      {/* Optional Action Button */}
      {showAction && (
        <div className="pt-2">
          {actionHref ? (
            <Button asChild variant="default" size="sm">
              <Link href={actionHref}>{actionLabel}</Link>
            </Button>
          ) : (
            <Button
              type="button"
              variant="default"
              size="sm"
              onClick={onActionClick}
            >
              {actionLabel}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
