import type { Metadata } from "next";
import React from "react";
import { constructMetadata } from "@/utils/seo";
import { SITE_CONFIG } from "@/constants/siteConfig";

// Generate route-specific SEO metadata and OpenGraph tags for the /models directory
export const metadata: Metadata = constructMetadata({
  title: "Featured Adult Models & Exclusive Creators",
  description: `Explore top adult models, trending stars, and verified exclusive creators on ${SITE_CONFIG.name}. Browse full model profiles and stream their latest HD & 4K videos.`,
  path: "/models",
  keywords: [
    `${SITE_CONFIG.name} models`,
    "Top Adult Models",
    "Verified Adult Creators",
    "Exclusive Adult Models",
    "Best Adult Model Directory",
    "Trending Adult Stars",
    "HD Adult Model Videos",
    "Popular Female Adult Performers",
    "Independent Adult Creators",
    "Featured Models List",
    "Watch Exclusive Model Videos",
    "New Adult Models 2026",
    "Adult Video Stars Directory",
  ],
});

// Pass-through layout wrapper for /models routes
export default function ModelsLayout({ children }: LayoutProps<"/models">) {
  return <>{children}</>;
}