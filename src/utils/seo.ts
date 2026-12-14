import type { Metadata } from "next";
import { SITE_CONFIG } from "@/constants/siteConfig";

interface ConstructMetadataProps {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
  image?: string | null;
  type?: "website" | "video.other" | "profile";
  noIndex?: boolean;
}

/**
 * Builds standardized Next.js `Metadata` with canonical URLs, OpenGraph/Twitter cards,
 * RTA adult compliance tags, and crawler indexing directives.
 */
export function constructMetadata({
  title,
  description,
  path,
  keywords = [],
  image,
  type = "website",
  noIndex = false,
}: ConstructMetadataProps): Metadata {
  const siteName = SITE_CONFIG.name;

  // Strip any trailing "| SiteName" or "- SiteName" suffix already present in database SEO titles
  const escapedSiteName = siteName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const siteSuffixRegex = new RegExp(
    `(\\s*[|\\-]\\s*${escapedSiteName})+$`,
    "i",
  );
  const cleanTitle = title.replace(siteSuffixRegex, "").trim();

  // Construct full title with site name guaranteed to appear only once
  const fullTitle = `${cleanTitle} | ${siteName}`;
  const resolvedImage = image?.trim() || SITE_CONFIG.defaultOgImage;

  return {
    metadataBase: new URL(SITE_CONFIG.url),
    title: {
      absolute: fullTitle,
    },
    description,
    keywords,
    icons: {
      icon: [
        { url: "/favicon.ico", sizes: "any" },
        { url: "/logo.png", type: "image/png", sizes: "512x512" },
      ],
      apple: [{ url: "/logo.png", sizes: "180x180", type: "image/png" }],
    },  
    alternates: {
      canonical: path,
    },
    openGraph: {
      title: fullTitle,
      description,
      url: path,
      siteName,
      type,
      images: [
        {
          url: resolvedImage,
          width: 1200,
          height: 630,
          alt: cleanTitle,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [resolvedImage],
    },
    other: {
      rating: "adult",
      RATING: "RTA-5042-1996-1400-1577-RTA",
    },
    robots: noIndex
      ? { index: false, follow: false }
      : {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            "max-video-preview": -1,
            "max-image-preview": "large",
          },
        },
  };
}
