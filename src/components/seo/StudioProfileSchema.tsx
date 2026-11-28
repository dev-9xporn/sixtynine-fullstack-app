import { SITE_CONFIG } from "@/constants/siteConfig";

interface StudioProfileSchemaProps {
  /** Studio or channel display name */
  name: string;
  /** URL-safe slug used under `/studios/[slug]` */
  slug: string;
  /** Optional studio overview or bio */
  description?: string | null;
  /** Studio logo or avatar URL (relative or absolute) */
  logo?: string | null;
  /** Total published videos belonging to this studio */
  totalVideos?: number;
}

/**
 * Normalizes a relative or absolute logo path into a full `https://` URL.
 * Google Structured Data requires absolute URLs for Organization logos.
 */
function toAbsoluteUrl(
  url: string | null | undefined,
  baseUrl: string,
): string | undefined {
  const cleaned = url?.trim();
  if (!cleaned) return undefined;
  if (cleaned.startsWith("http://") || cleaned.startsWith("https://")) {
    return cleaned;
  }
  return `${baseUrl}${cleaned.startsWith("/") ? "" : "/"}${cleaned}`;
}

/**
 * Renders Schema.org `CollectionPage` + `Organization` JSON-LD structured data.
 * Identifies studio channel pages and their associated video catalog for search crawlers.
 */
export function StudioProfileSchema({
  name,
  slug,
  description,
  logo,
  totalVideos,
}: StudioProfileSchemaProps) {
  const baseUrl = SITE_CONFIG.url.replace(/\/+$/, "");
  const studioUrl = `${baseUrl}/studios/${encodeURIComponent(slug)}`;
  const resolvedLogo = toAbsoluteUrl(logo, baseUrl);
  const cleanDescription = description?.trim();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: `${name} | ${SITE_CONFIG.name}`,
    url: studioUrl,
    isFamilyFriendly: false,
    ...(cleanDescription && { description: cleanDescription }),
    ...(typeof totalVideos === "number" &&
      totalVideos >= 0 && {
        mainEntityOfPage: {
          "@type": "ItemList",
          numberOfItems: Math.floor(totalVideos),
        },
      }),
    mainEntity: {
      "@type": "Organization",
      name,
      url: studioUrl,
      ...(cleanDescription && { description: cleanDescription }),
      ...(resolvedLogo && {
        logo: {
          "@type": "ImageObject",
          url: resolvedLogo,
        },
      }),
      ...(typeof totalVideos === "number" &&
        totalVideos >= 0 && {
          knowsAbout: `${Math.floor(totalVideos)} HD & 4K Video Releases`,
        }),
    },
  };

  return (
    <script
      type="application/ld+json"
      // Escape `<` to prevent premature `</script>` termination from studio descriptions
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
      }}
    />
  );
}