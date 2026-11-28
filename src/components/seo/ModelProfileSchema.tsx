import { SITE_CONFIG } from "@/constants/siteConfig";

interface ModelProfileSchemaProps {
  /** Display name of the performer */
  name: string;
  /** URL-safe slug used under `/models/[slug]` */
  slug: string;
  /** Optional performer biography */
  bio?: string | null;
  /** Avatar or portrait URL (relative or absolute) */
  profileImage?: string | null;
  /** Country or formatted origin label */
  country?: string | null;
  /** Optional gender string (omitted if "unknown") */
  gender?: string;
  /** Alternative stage names or aliases */
  aliases?: string[];
  /** Verified external profile URLs (only valid http/https links are emitted) */
  socialLinks?: string[];
  /** Total published videos associated with this performer */
  totalVideos?: number;
}

/**
 * Normalizes a relative or absolute asset path into a full `https://` URL.
 * Google Structured Data requires absolute URLs for all image fields.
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
 * Renders Schema.org `ProfilePage` + `Person` JSON-LD structured data.
 * Helps search engines associate performer metadata, aliases, and social profiles
 * with the canonical `/models/[slug]` route.
 */
export function ModelProfileSchema({
  name,
  slug,
  bio,
  profileImage,
  country,
  gender,
  aliases = [],
  socialLinks = [],
  totalVideos,
}: ModelProfileSchemaProps) {
  const baseUrl = SITE_CONFIG.url.replace(/\/+$/, "");
  const profileUrl = `${baseUrl}/models/${encodeURIComponent(slug)}`;
  const resolvedImage = toAbsoluteUrl(profileImage, baseUrl);
  const cleanBio = bio?.trim();

  // Deduplicate and sanitize optional arrays before serializing
  const validAliases = Array.from(
    new Set(aliases.map((alias) => alias.trim()).filter(Boolean)),
  );
  const validSocialLinks = Array.from(
    new Set(
      socialLinks
        .map((link) => link.trim())
        .filter((link) => /^https?:\/\//i.test(link)),
    ),
  );

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    name: `${name} | ${SITE_CONFIG.name}`,
    url: profileUrl,
    isFamilyFriendly: false,
    mainEntity: {
      "@type": "Person",
      name,
      url: profileUrl,
      identifier: slug,
      ...(resolvedImage && { image: resolvedImage }),
      ...(cleanBio && { description: cleanBio }),
      ...(validAliases.length > 0 && { alternateName: validAliases }),
      ...(gender && gender.toLowerCase() !== "unknown" && { gender }),
      ...(country?.trim() && {
        nationality: {
          "@type": "Country",
          name: country.trim(),
        },
      }),
      ...(validSocialLinks.length > 0 && { sameAs: validSocialLinks }),
      ...(typeof totalVideos === "number" &&
        totalVideos >= 0 && {
          knowsAbout: `${Math.floor(totalVideos)} HD & 4K Video Releases`,
        }),
    },
  };

  return (
    <script
      type="application/ld+json"
      // Escape `<` to prevent premature `</script>` termination from user-supplied text
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
      }}
    />
  );
}