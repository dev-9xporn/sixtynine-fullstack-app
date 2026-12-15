import type { MetadataRoute } from "next";
import { SITE_CONFIG } from "@/constants/siteConfig";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE_CONFIG.name,
    short_name: SITE_CONFIG.name,
    description: `Watch Free HD & 4K Adult Videos | ${SITE_CONFIG.name}`,
    start_url: "/",
    display: "standalone",
    background_color: "#09090b", //#e41b68 
    theme_color: "#ec5f95",
    icons: [
      {
        src: "/logo.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/logo.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
