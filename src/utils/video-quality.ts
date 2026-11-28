/**
 * Extracts the highest ultra-HD badge (`"8K"` or `"4K"`) from a list of video resolutions.
 * Returns `null` for standard HD/SD resolutions (`1080p`, `720p`, etc.) so badges highlight UHD releases only.
 */
export function getHighestQuality(resolutions: string[]): string | null {
  if (!Array.isArray(resolutions) || resolutions.length === 0) {
    return null;
  }

  let maxNumericValue = -1;

  for (const res of resolutions) {
    if (!res || typeof res !== "string") continue;

    const normalized = res.trim().toLowerCase();
    let value = 0;

    if (normalized.includes("8k") || normalized.includes("4320")) {
      value = 4320;
    } else if (normalized.includes("4k") || normalized.includes("2160")) {
      value = 2160;
    } else {
      const parsed = parseInt(normalized.replace(/\D/g, ""), 10);
      if (!isNaN(parsed)) {
        value = parsed;
      }
    }

    if (value > maxNumericValue) {
      maxNumericValue = value;
    }
  }

  // Return a badge only for 4K (2160p) and above; return null for 1080p and lower
  if (maxNumericValue >= 4320) return "8K";
  if (maxNumericValue >= 2160) return "4K";

  return null;
}