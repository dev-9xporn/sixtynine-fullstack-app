import { toTitleCase } from "./formatString";

/**
 * Normalizes raw media filenames or slugs into readable Title Case strings.
 *
 * @example
 * cleanFilenameToTitle("14771118_uhd_2880_2160_sample-video_file.mp4") // "Sample Video File"
 */
export function cleanFilenameToTitle(filename: string): string {
  if (!filename || typeof filename !== "string") return "";

  // 1. Strip file extension (.mp4, .mkv, .mov, etc.)
  let cleaned = filename.replace(/\.[^/.]+$/, "");

  // 2. Strip leading numeric IDs, timestamps, and resolution/fps prefixes
  cleaned = cleaned
    .replace(/^[0-9]+[_-]+/, "")
    .replace(/(?:[0-9]+x[0-9]+|[0-9]+fps|uhd|hd|sd)[_-]+/gi, "");

  // 3. Replace underscores, hyphens, and dots with single spaces
  cleaned = cleaned.replace(/[_\-\.]+/g, " ");

  // 4. Collapse consecutive whitespace and trim
  cleaned = cleaned.replace(/\s+/g, " ").trim();

  // 5. Convert to Title Case
  return toTitleCase(cleaned);
}
