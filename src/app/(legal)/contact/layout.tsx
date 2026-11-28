import { SITE_CONFIG } from "@/constants/siteConfig";
import { constructMetadata } from "@/utils/seo";
import type { Metadata } from "next";
import React from "react";

export const metadata: Metadata = constructMetadata({
  title: "Contact Us",
  description: `Get in touch with the ${SITE_CONFIG.name} support team for technical help, legal inquiries, DMCA takedowns, or general support.`,
  path: "/contact",
  keywords: [
    `Contact ${SITE_CONFIG.name}`,
    `${SITE_CONFIG.name} support`,
    "customer support",
    "legal inquiries",
  ],
});

export default function AboutLayout({ children }: LayoutProps<"/contact">) {
  return <div>{children}</div>;
}
