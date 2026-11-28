import type { ComponentPropsWithoutRef } from "react";
import { cn } from "@/lib/utils";

export type PageWrapperProps = ComponentPropsWithoutRef<"div">;

/**
 * Standard page-level layout container providing consistent vertical spacing
 * and flex/grid overflow protection (`min-w-0`) across all routes.
 */
export function PageWrapper({
  children,
  className,
  ...props
}: PageWrapperProps) {
  return (
    <div
      className={cn(
        "w-full min-w-0 space-y-4 py-2 sm:space-y-5 sm:py-3",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}
