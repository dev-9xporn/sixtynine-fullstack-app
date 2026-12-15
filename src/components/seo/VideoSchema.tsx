import { SITE_CONFIG } from "@/constants/siteConfig";

interface VideoSchemaProps {
  /** Video title displayed in search snippets */
  title: string;
  /** Video summary/description (falls back automatically if empty) */
  description: string;
  /** Grid or player poster thumbnail URL */
  thumbnailUrl?: string | null;
  /** Publication timestamp (ISO string or Date) */
  uploadDate?: string | Date | null;
  /** Total runtime in seconds */
  durationSeconds?: number;
  /** Full canonical URL of the watch page */
  pageUrl: string;
  /** Total view count for InteractionCounter rich data */
  viewsCount?: number;
  /** Performers featured in this video */
  models?: { name: string; slug: string }[];
  /** Producing studio or channel */
  studio?: { name: string; slug: string };
  /** Descriptive tags emitted as comma-separated keywords */
  tags?: string[];
}

/**
 * Converts a duration in seconds into an ISO 8601 duration string (e.g., `PT32M59S`).
 * Required by Google VideoObject structured data guidelines.
 */
function formatIsoDuration(totalSeconds: number): string {
  const seconds = Math.max(1, Math.floor(totalSeconds));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;

  let iso = "PT";
  if (hours > 0) iso += `${hours}H`;
  if (minutes > 0) iso += `${minutes}M`;
  if (remainingSeconds > 0 || iso === "PT") iso += `${remainingSeconds}S`;

  return iso;
}

/**
 * Parses a date input into a valid ISO 8601 timestamp string.
 * Falls back to a safe baseline ISO timestamp because Google requires `uploadDate` on VideoObject.
 */
function resolveIsoUploadDate(dateInput?: string | Date | null): string {
  if (dateInput) {
    const parsed =
      dateInput instanceof Date ? dateInput : new Date(String(dateInput));
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString();
    }
  }
  return new Date("2026-01-01T00:00:00.000Z").toISOString();
}

/**
 * Normalizes a relative or absolute image path into a full `https://` URL,
 * falling back to the site's default OpenGraph image when missing.
 */
function toAbsoluteUrl(
  url: string | null | undefined,
  baseUrl: string,
): string {
  const cleaned = url?.trim();
  if (!cleaned) {
    return `${baseUrl}${SITE_CONFIG.defaultOgImage}`;
  }
  if (cleaned.startsWith("http://") || cleaned.startsWith("https://")) {
    return cleaned;
  }
  return `${baseUrl}${cleaned.startsWith("/") ? "" : "/"}${cleaned}`;
}

/**
 * Renders Schema.org `VideoObject` JSON-LD structured data for watch pages.
 * Enables Google Video indexing, duration badges, and WatchAction view counters.
 */
export function VideoSchema({
  title,
  description,
  thumbnailUrl,
  uploadDate,
  durationSeconds,
  pageUrl,
  viewsCount,
  models = [],
  studio,
  tags = [],
}: VideoSchemaProps) {
  const baseUrl = SITE_CONFIG.url.replace(/\/+$/, "");
  const resolvedThumbnail = toAbsoluteUrl(thumbnailUrl, baseUrl);
  const validUploadDate = resolveIsoUploadDate(uploadDate);
  const safeDescription =
    description?.trim() || `Watch ${title} in HD on ${SITE_CONFIG.name}.`;

  const uniqueKeywords = Array.from(
    new Set(tags.map((tag) => tag.trim()).filter(Boolean)),
  );

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "VideoObject",
    name: title,
    description: safeDescription,
    thumbnailUrl: [resolvedThumbnail],
    uploadDate: validUploadDate,
    ...(typeof durationSeconds === "number" &&
      durationSeconds > 0 && {
        duration: formatIsoDuration(durationSeconds),
      }),
    url: pageUrl,
    embedUrl: pageUrl,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": pageUrl,
    },
    isFamilyFriendly: false,
    ...(typeof viewsCount === "number" &&
      viewsCount >= 0 && {
        interactionStatistic: {
          "@type": "InteractionCounter",
          interactionType: { "@type": "WatchAction" },
          userInteractionCount: Math.floor(viewsCount),
        },
      }),
    ...(models.length > 0 && {
      actor: models.map((model) => ({
        "@type": "Person",
        name: model.name,
        url: `${baseUrl}/models/${encodeURIComponent(model.slug)}`,
      })),
    }),
    ...(studio && {
      productionCompany: {
        "@type": "Organization",
        name: studio.name,
        url: `${baseUrl}/studios/${encodeURIComponent(studio.slug)}`,
      },
    }),
    ...(uniqueKeywords.length > 0 && {
      keywords: uniqueKeywords.join(", "),
    }),
    publisher: {
      "@type": "Organization",
      name: SITE_CONFIG.name,
      url: baseUrl,
      logo: {
        "@type": "ImageObject",
        url: `${baseUrl}${SITE_CONFIG.defaultOgImage}`,
      },
    },
  };

  return (
    <script
      type="application/ld+json"
      // Escape `<` to prevent premature `</script>` termination from video titles or tags
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
      }}
    />
  );
}
