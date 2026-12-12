import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  ShieldAlert,
  AlertOctagon,
  Mail,
  ChevronRight,
  ExternalLink,
} from "lucide-react";
import { SITE_CONFIG } from "@/constants/siteConfig";
import { constructMetadata } from "@/utils/seo";

export const metadata: Metadata = constructMetadata({
  title: "DMCA Copyright Policy",
  description: `DMCA copyright infringement notice, takedown request requirements, and designated agent contact guidelines for ${SITE_CONFIG.name}.`,
  path: "/dmca",
  keywords: [
    `${SITE_CONFIG.name} DMCA`,
    "DMCA takedown notice",
    "copyright infringement policy",
    "content removal request",
  ],
});

const REQUIREMENTS = [
  "1. Authorized physical or electronic signature.",
  "2. Identification of the copyrighted work claimed to be infringed.",
  "3. Exact URL(s) on our site to locate the infringing material.",
  "4. Complaining party's full contact info (name, address, email).",
  "5. A good-faith statement that use of the material is unauthorized.",
  "6. Statement under penalty of perjury that the information is accurate.",
];

export default function DmcaPage() {
  return (
    <div className="max-w-4xl mx-auto py-6 sm:py-10">
      {/* Header */}
      <div className="space-y-3 pb-6 border-b border-border">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Link href="/" className="hover:text-foreground transition-colors">
            Home
          </Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="text-foreground font-medium">DMCA</span>
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-foreground">
          DMCA Copyright Policy
        </h1>
        <p className="text-xs text-muted-foreground">
          Last Updated: {SITE_CONFIG.lastUpdated}
        </p>
      </div>

      <div className="mt-6 space-y-6 text-sm leading-relaxed text-muted-foreground">
        {/* Intro */}
        <p>
          In accordance with Title 17, U.S.C. Section 512(c),{" "}
          <strong className="text-foreground">{SITE_CONFIG.name}</strong> will
          respond expeditiously to valid copyright infringement claims sent to
          our designated agent.
        </p>

        {/* Warning Box */}
        <div className="p-4 rounded-xl bg-destructive/5 border border-destructive/20 text-xs text-foreground space-y-1">
          <div className="flex items-center gap-2 font-bold text-destructive">
            <AlertOctagon className="w-4 h-4 shrink-0" />
            <span>17 U.S.C. § 512(f) Warning</span>
          </div>
          <p className="text-muted-foreground">
            Knowing material misrepresentations in a notification subject the
            alleging party to liability for damages and legal fees.
          </p>
        </div>

        {/* Requirements */}
        <div className="space-y-3">
          <h2 className="text-base font-bold text-foreground flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-primary" />
            Takedown Notice Requirements
          </h2>
          <p className="text-xs">
            To file a valid DMCA notice, you must provide a written
            communication containing:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            {REQUIREMENTS.map((req, index) => (
              <div
                key={index}
                className="p-3 rounded-lg bg-card border border-border font-medium text-foreground/90"
              >
                {req}
              </div>
            ))}
          </div>
        </div>

        {/* External Clarification */}
        <p className="text-xs">
          Note:{" "}
          <strong className="text-foreground">{SITE_CONFIG.domain}</strong> does
          not host video files; all media is indexed from external hosts. Valid
          notices will result in immediate link removal within 1 to 4 business
          days.
        </p>

        {/* Contact Footer Card */}
        <div className="p-5 rounded-xl bg-card border border-border flex flex-col sm:flex-row items-center justify-between gap-4 pt-4">
          <div className="space-y-1 text-center sm:text-left">
            <h2 className="text-sm font-bold text-foreground flex items-center gap-2 justify-center sm:justify-start">
              <Mail className="w-4 h-4 text-primary" /> Designated Copyright
              Agent
            </h2>
            <p className="text-xs text-muted-foreground">
              Email:{" "}
              <a
                href={`mailto:${SITE_CONFIG.privacyEmail}?subject=DMCA%20Takedown%20Request`}
                className="text-primary underline underline-offset-2 font-medium"
              >
                {SITE_CONFIG.privacyEmail}
              </a>
            </p>
          </div>

          <div className="flex gap-2 shrink-0">
            <a
              href={`mailto:${SITE_CONFIG.privacyEmail}?subject=DMCA%20Takedown%20Request`}
              className="px-4 py-2 rounded-lg bg-primary text-primary-foreground font-medium text-xs hover:opacity-90 transition-opacity flex items-center gap-1.5"
            >
              <span>Send Notice</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
