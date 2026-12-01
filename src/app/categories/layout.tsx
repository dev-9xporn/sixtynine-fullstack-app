import type { Metadata } from "next";
import React from "react";
import { constructMetadata } from "@/utils/seo";
import { SITE_CONFIG } from "@/constants/siteConfig";

// Generate route-specific SEO metadata and OpenGraph tags for the /categories directory
export const metadata: Metadata = constructMetadata({
  title: "Browse All Adult Video Categories & Genres",
  description: `Check out popular porn categories and niches in HD and 4K quality at ${SITE_CONFIG.name}. Search A-Z genres and watch videos for free.`,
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
export default function CategoriesLayout({
  children,
}: LayoutProps<"/categories">) {
  return <>{children}</>;
}
