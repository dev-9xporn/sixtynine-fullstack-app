  import type { MetadataRoute } from "next";
  import { SITE_CONFIG } from "@/constants/siteConfig";

  /**
   * Generates robots.txt directives for search engine crawlers.
   * Allows indexable public routes and blocks private/utility/duplicate query paths
   * to preserve crawl budget.
   */
  export default function robots(): MetadataRoute.Robots {
    const baseUrl = SITE_CONFIG.url.replace(/\/+$/, "");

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
      sitemap: `${baseUrl}/sitemap.xml`,
      host: baseUrl,
    };
  }