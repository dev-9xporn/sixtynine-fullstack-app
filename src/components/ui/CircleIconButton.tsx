"use client";

import { LucideIcon } from "lucide-react";

export interface CircleIconButtonProps {
  icon: LucideIcon;
  onClick: () => void;
  ariaLabel: string;
  className?: string;
  iconClassName?: string;
  isVisible?: boolean;
  wrapperClassName?: string;
}

export function CircleIconButton({
  icon: Icon,
  onClick,
  ariaLabel,
  className = "",
  iconClassName = "w-5 h-5",
  isVisible = true,
  wrapperClassName = "",
}: CircleIconButtonProps) {
  return (
    <div
      className={`absolute z-15 h-full flex items-center transition-opacity duration-300 ${wrapperClassName} ${
        isVisible
          ? "opacity-100 pointer-events-auto"
          : "opacity-0 pointer-events-none"
      }`}
    >
      <button
        onClick={onClick}
        aria-label={ariaLabel}
        className={`w-8 h-8 rounded-full bg-muted/90 hover:bg-muted text-foreground flex items-center justify-center shadow-md transition-transform active:scale-95 cursor-pointer ${className}`}
      >
        <Icon className={iconClassName} />
      </button>
    </div>
  );
}
