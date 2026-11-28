import type { ReactNode } from "react";

export interface PageHeaderProps {
  title: string;
  actions?: ReactNode;
}

/**
 * Reusable section/page header displaying a primary accent indicator,
 * an H1 heading, and an optional right-aligned actions slot.
 */
export function PageHeader({ title, actions }: PageHeaderProps) {
  return (
    <header className="flex flex-col justify-between gap-2.5 sm:flex-row sm:items-center">
      <div className="flex items-center gap-2.5">
        <span
          aria-hidden="true"
          className="h-5 w-1 shrink-0 rounded-full bg-primary sm:h-6"
        />
        <h1 className="text-base font-bold tracking-tight text-foreground sm:text-lg md:text-xl">
          {title}
        </h1>
      </div>

      {actions && (
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
      )}
    </header>
  );
}
