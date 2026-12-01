import { getHighestQuality } from "@/utils/video-quality";

interface NamedEntity {
  name: string;
}

export interface BuildSeoVideoTitleOptions {
  /** Cleaned base video title */
  title: string;
  /** Populated performers / models */
  models?: NamedEntity[];
  /** Populated studios / playlists */
  studios?: NamedEntity[];
  /** Available resolutions array e.g. ["1080p", "720p"] or ["4K"] */
  resolutions?: string[] | null;
  /** Optional explicit highest quality label if already resolved */
  maxQuality?: string | null;
  /** Max number of cast names to display before "& More" (default: 2) */
  maxVisibleCast?: number;
  /** Max number of studios to display before "& More" (default: 2) */
  maxVisibleStudios?: number;
  /** Optional max length cap (e.g., 58 for HTML <title>, 100 for Video Sitemap) */
  maxLength?: number;
}

/**
 * Keeps HTML <title> within ~58 chars so adding "| SiteName" stays under Google/Bing's 65-70 char limit.
 */
export function clampHtmlMetaTitle(title: string, maxLen = 58): string {
  const cleaned = title.replace(/\s+/g, " ").trim();
  if (cleaned.length <= maxLen) return cleaned;
  const cut = cleaned.slice(0, maxLen - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return (lastSpace > 35 ? cut.slice(0, lastSpace) : cut).trim();
}

/**
 * Checks if a term already exists inside the base text (case-insensitive word boundary).
 */
function containsTerm(baseText: string, term: string): boolean {
  if (!baseText || !term) return false;
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`\\b${escaped}\\b`, "i").test(baseText);
}

/**
 * Converts lowercase/mixed entity names (like "julia james") to Title Case ("Julia James").
 */
function toTitleCase(str: string): string {
  return str
    .trim()
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

/**
 * Normalizes the base video title without breaking acronyms like VIP, POV, etc.
 */
function normalizeBaseTitle(rawTitle: string): string {
  const cleaned = rawTitle
    .replace(/\s+/g, " ")
    .replace(/^[-–—|:.\s]+|[-–—|:.\s]+$/g, "")
    .trim();

  if (!cleaned) return "Untitled Video";

  if (cleaned === cleaned.toLowerCase()) {
    return toTitleCase(cleaned);
  }

  return cleaned;
}

/**
 * Formats an array of entity names cleanly for 1, 2, or large (3–10+) lists.
 */
function formatEntityList(names: string[], maxVisible: number): string {
  if (names.length === 0) return "";
  if (names.length === 1) return names[0];
  if (names.length === 2 || maxVisible >= names.length) {
    return `${names.slice(0, -1).join(", ")} & ${names[names.length - 1]}`;
  }
  const visible = names.slice(0, maxVisible).join(", ");
  return `${visible} & More`;
}

/**
 * Checks whether the resolved quality is 1080p or higher (e.g., 1080p, 1440p, 2K, 4K, 2160p, 8K).
 */
function resolveHighQualityTag(
  resolutions?: string[] | null,
  maxQuality?: string | null,
): string | null {
  const rawQuality =
    maxQuality?.trim() ||
    (Array.isArray(resolutions) && resolutions.length > 0
      ? getHighestQuality(resolutions)
      : null);

  if (!rawQuality) return null;

  const upper = rawQuality.toUpperCase();

  if (upper.includes("8K") || upper.includes("4320")) return "8K";
  if (upper.includes("4K") || upper.includes("2160")) return "4K";
  if (upper.includes("2K") || upper.includes("1440")) return "1440p";
  if (upper.includes("1080") || upper === "FHD" || upper === "FULL HD") {
    return "1080p";
  }

  const numericMatch = upper.match(/(\d{3,4})P?/);
  if (numericMatch) {
    const height = Number(numericMatch[1]);
    if (height >= 2160) return "4K";
    if (height >= 1080) return `${height}p`;
  }

  return null;
}

/**
 * Builds an SEO-optimized video title handling large casts (10+ models),
 * multiple studios (5+ playlists), and high-resolution badges (>= 1080p).
 */
export function buildSeoVideoTitle({
  title,
  models = [],
  studios = [],
  resolutions,
  maxQuality,
  maxVisibleCast = 2,
  maxVisibleStudios = 2,
  maxLength,
}: BuildSeoVideoTitleOptions): string {
  const baseTitle = normalizeBaseTitle(title) || "Untitled Video";

  const validModels = Array.from(
    new Set(
      models
        .map((m) => (m.name ? toTitleCase(m.name) : ""))
        .filter(
          (name): name is string =>
            Boolean(name) && !containsTerm(baseTitle, name),
        ),
    ),
  );

  const validStudios = Array.from(
    new Set(
      studios
        .map((s) => (s.name ? toTitleCase(s.name) : ""))
        .filter(
          (name): name is string =>
            Boolean(name) && !containsTerm(baseTitle, name),
        ),
    ),
  );

  const modelPrefix = formatEntityList(validModels, maxVisibleCast);
  const studioLabel = formatEntityList(validStudios, maxVisibleStudios);

  let coreTitle = baseTitle;

  if (modelPrefix && studioLabel) {
    coreTitle = `${modelPrefix} - ${baseTitle} (${studioLabel})`;
  } else if (modelPrefix) {
    coreTitle = `${modelPrefix} - ${baseTitle}`;
  } else if (studioLabel) {
    coreTitle = `${baseTitle} (${studioLabel})`;
  }

  const highQualityTag = resolveHighQualityTag(resolutions, maxQuality);
  const fullTitle = highQualityTag
    ? `${coreTitle} [${highQualityTag}]`
    : coreTitle;

  return maxLength ? clampHtmlMetaTitle(fullTitle, maxLength) : fullTitle;
}