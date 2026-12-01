import type { Metadata } from "next";
import { SITE_CONFIG } from "@/constants/siteConfig";
import { constructMetadata } from "@/utils/seo";

/**
 * Default SEO metadata for the `/studios` route segment.
 * Child routes (such as `/studios/[slug]`) override this via `generateMetadata`.
 */
export const metadata: Metadata = constructMetadata({
  title: "Top Adult Studios & Exclusive Production Channels",
  description: `Find your favorite adult production studios, networks, and exclusive channels on ${SITE_CONFIG.name}. Watch full HD & 4K videos and movies from verified brands.`,
  path: "/studios",
  keywords: [
    `${SITE_CONFIG.name} studios`,
    "Top adult studios",
    "Official adult networks",
    "Exclusive production channels",
    "4K adult studio scenes",
    "HD adult channels directory",
    "Verified adult brands",
    "Full length studio releases",
    "Popular adult production companies",
    "Adult studio networks list",
  ],
});

/**
 * Studios Section Layout (Server Component)
 * Acts as a lightweight pass-through wrapper while providing route-level metadata.
 */
export default function StudiosLayout({ children }: LayoutProps<"/studios">) {
  return <>{children}</>;
}
