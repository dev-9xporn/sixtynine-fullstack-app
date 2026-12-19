import type { MetadataRoute } from "next";
import { SITE_CONFIG } from "@/constants/siteConfig";

export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  const rawUrl =
    SITE_CONFIG?.url ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    "https://9xporn.com";
  const baseUrl = rawUrl.replace(/\/+$/, "");

  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          "/watch/",
          "/videos/",
          "/most-viewed",
          "/categories",
          "/models/",
          "/studios/",
          "/sitemap/",
        ],
        disallow: [
          "/api/",
          "/_next/",
          "/admin/",
          "/dashboard/",
          "/settings/",
          "/profile/",
          "/history",
          "/auth/",
          "/login",
          "/register",
          "/search",
          "/*?q=*",
          "/*?query=*",
          "/*?sort=*",
          "/*?filter=*",
          "/*?autoplay=*",
        ],
      },
    ],
    sitemap: [
      `${baseUrl}/sitemap/static.xml`,
      `${baseUrl}/sitemap/models-0.xml`,
      `${baseUrl}/sitemap/videos-0.xml`,
    ],
    host: baseUrl,
  };
}
