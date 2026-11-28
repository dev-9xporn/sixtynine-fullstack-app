import type { Metadata } from "next";
import { SITE_CONFIG } from "@/constants/siteConfig";
import NotFoundContent from "./not-found-content";

export const metadata: Metadata = {
  title: `404 - Page Not Found | ${SITE_CONFIG.name}`,
  description: "The page you are looking for doesn't exist or has been moved.",
  robots: {
    index: false,
    follow: false,
  },
};

/**
 * Global 404 Not Found Page (Server Component)
 * Renders the client-side 404 experience with explicit noindex directives.
 */
export default function NotFound() {
  return <NotFoundContent />;
}
