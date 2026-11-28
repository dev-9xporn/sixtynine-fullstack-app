const rawDomain = (process.env.NEXT_PUBLIC_SITE_DOMAIN || "example.com")
  .replace(/^https?:\/\//i, "")
  .replace(/\/+$/, "");

const normalizedUrl =
  process.env.NEXT_PUBLIC_SITE_URL || `https://${rawDomain}`;

const siteName = process.env.NEXT_PUBLIC_SITE_NAME || "Platform";

/**
 * Global site metadata, canonical base URL, OpenGraph defaults, and compliance contacts.
 * Consumed by SEO metadata helpers, JSON-LD schemas, sitemaps, and legal pages.
 */
export const SITE_CONFIG = {
  name: siteName,
  domain: rawDomain,
  /** Full canonical origin URL without trailing slash (e.g., `https://example.com`) */
  url: normalizedUrl.replace(/\/+$/, ""),
  description: `Stream free HD and 4K adult videos on ${siteName}. Explore exclusive scenes, top models, leading studios, and fresh daily uploads with fast, seamless playback.`,
  /** Default OpenGraph fallback image path resolved relative to `/public` */
  defaultOgImage: "/brand-cover.jpg",
  contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL || "support@example.com",
  privacyEmail: process.env.NEXT_PUBLIC_PRIVACY_EMAIL || "privacy@example.com",
  legalEntity: process.env.NEXT_PUBLIC_COMPANY_NAME || "Company Name Inc.",
  lastUpdated: "May 24, 2026",
} as const;
