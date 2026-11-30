export interface CleanMetaDescriptionOptions {
  /** Primary description text (e.g., seo.metaDescription or media.description) */
  description?: string | null;
  /** Guaranteed fallback text if description is empty or unusable */
  fallback: string;
  /** Maximum character limit (default: 160 for meta tags, use 500 for video sitemaps) */
  maxLength?: number;
}

/**
 * Normalizes, cleans pre-truncated "..." strings, and trims descriptions cleanly
 * at word or sentence boundaries without leaving cut-off partial words.
 */
export function cleanMetaDescription({
  description,
  fallback,
  maxLength = 160,
}: CleanMetaDescriptionOptions): string {
  const safeMax = Math.max(50, Math.floor(maxLength));
  const cleaned = (description || "").replace(/\s+/g, " ").trim();

  if (!cleaned) {
    return trimAtWordBoundary(fallback.replace(/\s+/g, " ").trim(), safeMax);
  }

  // Handle descriptions stored in DB already truncated with "..." or "…"
  if (cleaned.endsWith("...") || cleaned.endsWith("…")) {
    const withoutDots = cleaned.replace(/[.…]+$/, "").trim();
    const lastSpace = withoutDots.lastIndexOf(" ");
    const cleanCut =
      lastSpace > 40 ? withoutDots.slice(0, lastSpace).trim() : withoutDots;

    if (!cleanCut) {
      return trimAtWordBoundary(fallback.replace(/\s+/g, " ").trim(), safeMax);
    }

    const closedSentence = /[.!?]$/.test(cleanCut) ? cleanCut : `${cleanCut}.`;
    return closedSentence.length <= safeMax
      ? closedSentence
      : trimAtWordBoundary(closedSentence, safeMax);
  }

  return trimAtWordBoundary(cleaned, safeMax);
}

/**
 * Trims text within maxLength at a clean sentence or word boundary.
 */
function trimAtWordBoundary(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;

  const sliced = text.slice(0, maxLength - 1);

  // Prefer ending at a complete sentence if a period exists in the latter half
  const lastPeriod = sliced.lastIndexOf(".");
  if (lastPeriod >= Math.floor(maxLength * 0.6)) {
    return sliced.slice(0, lastPeriod + 1).trim();
  }

  // Otherwise cut cleanly at the last word boundary
  const lastSpace = sliced.lastIndexOf(" ");
  const cut =
    lastSpace > Math.floor(maxLength * 0.5)
      ? sliced.slice(0, lastSpace).trim()
      : sliced.trim();

  return /[.!?]$/.test(cut) ? cut : `${cut}.`;
}
