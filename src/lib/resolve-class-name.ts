import type { ClassValue } from "cn";
import { createCn } from "cn/config";

export type ClassName<State> = ClassValue | ((state: State) => ClassValue);

/**
 * Resolves static or state-dependent class names for Video.js UI skin primitives.
 */
export function resolveClassName<State>(
  className: ClassName<State>,
  state: State,
): ClassValue {
  return typeof className === "function" ? className(state) : className;
}

/**
 * Custom Tailwind token groups for the Video.js player skin (kept in sync with `styles/tailwind.css`).
 */
export const mediaTheme = {
  blur: ["media-hidden", "media-hidden-popup"],
  color: [
    "media-accent",
    "media-background",
    "media-border",
    "media-controls",
    "media-controls-foreground",
    "media-foreground",
    "media-live",
    "media-muted",
    "media-muted-foreground",
    "media-popover",
    "media-popover-foreground",
    "media-primary",
    "media-primary-foreground",
    "media-ring",
    "media-backdrop",
  ],
  container: [
    "media-280",
    "media-xs",
    "media-360",
    "media-sm",
    "media-md",
    "media-lg",
    "media-xl",
    "media-2xl",
    "media-dialog",
  ],
  "drop-shadow": ["media-icon"],
  radius: [
    "media-control",
    "media-controls",
    "media-dialog",
    "media-menu-item",
    "media-pill",
    "media-player",
    "media-popup",
  ],
  shadow: ["media-hairline", "media-separator", "media-thumb", "media-tooltip"],
  spacing: [
    "media-icon-sm",
    "media-icon",
    "media-icon-lg",
    "media-icon-xl",
    "media-control",
    "media-dialog-width",
    "media-hidden-offset",
    "media-hidden-indicator-offset",
    "media-hidden-preview-offset",
    "media-hidden-seek-offset",
  ],
  text: ["media-xs", "media-sm", "media", "media-lg", "media-xl"],
  "text-shadow": ["media", "media-dialog"],
};

/**
 * Scoped class-name merger for Video.js player skin components so `text-media`
 * resolves as a font size rather than colliding with `text-media-*` colors.
 */
export const cn = createCn({ extend: { theme: mediaTheme } });
