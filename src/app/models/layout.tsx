import type { Metadata } from "next";
import React from "react";
import { constructMetadata } from "@/utils/seo";
import { SITE_CONFIG } from "@/constants/siteConfig";

// Generate route-specific SEO metadata and OpenGraph tags for the /models directory
export const metadata: Metadata = constructMetadata({
  title: "Featured Adult Models & Exclusive Creators",
  description: `Browse top adult model profiles and discover rising superstars on ${SITE_CONFIG.name}. Watch the newest HD & 4K videos from your favorite stars free.`,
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
