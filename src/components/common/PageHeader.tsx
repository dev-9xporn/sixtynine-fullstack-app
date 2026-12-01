import type { ReactNode } from "react";

export interface PageHeaderProps {
  title: string;
  as?: "h1" | "h2";
  actions?: ReactNode;
}

/**
 * Reusable section/page header displaying a primary accent indicator,
 * a configurable heading level (`h1` by default, `h2` for sub-sections),
 * and an optional right-aligned actions slot.
 */
export function PageHeader({
  title,
  as = "h1",
  actions,
}: PageHeaderProps) {
  const HeadingTag = as;

  return (
    <header className="flex flex-col justify-between gap-2.5 sm:flex-row sm:items-center">
      <div className="flex items-center gap-2.5">
        <span
          aria-hidden="true"
          className="h-5 w-1 shrink-0 rounded-full bg-primary sm:h-6"
        />
        <HeadingTag className="text-base font-bold tracking-tight text-foreground sm:text-lg md:text-xl">
          {title}
        </HeadingTag>
      </div>

      {actions && (
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
      )}
    </header>
  );
}