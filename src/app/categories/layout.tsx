import type { Metadata } from "next";
import React from "react";
import { constructMetadata } from "@/utils/seo";
import { SITE_CONFIG } from "@/constants/siteConfig";

// Generate route-specific SEO metadata and OpenGraph tags for the /categories directory
export const metadata: Metadata = constructMetadata({
  title: "Browse All Adult Video Categories & Genres",
  description: `Explore our massive collection of premium HD & 4K adult videos across all popular categories, niches, and genres. Filter and stream exactly what you're looking for on ${SITE_CONFIG.name}.`,
  path: "/categories",
  keywords: [
    `${SITE_CONFIG.name} categories`,
    "Adult video categories",
    "Browse adult videos by genre",
    "HD adult streaming categories",
    "Popular adult video niches",
    "All adult video genres",
    "Free HD adult videos by category",
    "Trending adult categories",
    "4K adult video genres",
    "Watch adult videos online",
    "Adult content directory",
    "Exclusive video categories",
  ],
});

// Pass-through layout wrapper for /categories routes
export default function CategoriesLayout({ children }: LayoutProps<"/models">) {
  return <>{children}</>;
}