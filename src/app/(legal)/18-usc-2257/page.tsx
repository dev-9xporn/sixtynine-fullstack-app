import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  Scale,
  ShieldCheck,
  AlertTriangle,
  Mail,
  ChevronRight,
  FileText,
  ExternalLink,
} from "lucide-react";
import { SITE_CONFIG } from "@/constants/siteConfig";
import { constructMetadata } from "@/utils/seo";

export const metadata: Metadata = constructMetadata({
  title: "18 U.S.C. § 2257 Compliance Statement",
  description: `18 U.S.C. 2257 and 28 C.F.R. 75 recordkeeping compliance statement, performer age verification, and primary producer exemption notice for ${SITE_CONFIG.name}.`,
  path: "/18-usc-2257",
  keywords: [
    `${SITE_CONFIG.name} 2257`,
    "18 U.S.C. 2257 statement",
    "28 C.F.R. 75 compliance",
    "age verification policy",
  ],
});

const EXEMPTION_POINTS = [
  {
    step: "1",
    title: "All Models 18+ Years Old",
    desc: "All performers, actors, models, and individuals appearing in visual depictions on this Website were at least 18 years of age at the time of creation.",
  },
  {
    step: "2",
    title: "Not a Primary Producer",
    desc: "The owners and operators of this Website are not primary producers (as defined in 18 U.S.C. § 2257) of any visual content displayed on this domain.",
  },
  {
    step: "3",
    title: "Simulated & Exempt Content",
    desc: "Visual depictions consisting of non-sexually explicit nudity or simulated sexual conduct are exempt under 28 C.F.R. Part 75 provisions.",
  },
  {
    step: "4",
    title: "Zero Tolerance & Abuse Reporting",
    desc: "We maintain a zero-tolerance policy for unlawful or non-consensual content. Users can immediately report violations via our contact form or flag button.",
  },
];

export default function Usc2257Page() {
  return (
    <div className="max-w-4xl mx-auto py-6 sm:py-10">
      {/* Page Header */}
      <div className="space-y-4 pb-8 border-b border-border">
        <div className="flex items-center gap-2 text-xs sm:text-sm text-muted-foreground">
          <Link href="/" className="hover:text-foreground transition-colors">
            Home
          </Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="text-foreground font-medium">18 U.S.C. 2257</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
          18 U.S.C. § 2257 Recordkeeping Statement
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground">
          Last Updated: {SITE_CONFIG.lastUpdated}
        </p>
      </div>

      {/* Main Content */}
      <div className="mt-8 space-y-10 text-sm leading-relaxed text-muted-foreground">
        {/* Main 2257 Legal Declaration Card */}
        <div className="p-5 rounded-2xl bg-card border border-border space-y-3 shadow-sm">
          <div className="flex items-center gap-2 text-foreground font-semibold text-base">
            <Scale className="w-5 h-5 text-primary shrink-0" />
            <span>Age Confirmation & Recordkeeping Exemption Notice</span>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            All models, actors, actresses, and other persons who appear in any
            visual depiction of actual or simulated sexually explicit conduct
            contained on{" "}
            <strong className="text-foreground">{SITE_CONFIG.domain}</strong>{" "}
            were at least <strong>18 years of age</strong> at the time of the
            creation of such depictions.
          </p>
          <p className="text-xs text-muted-foreground/90">
            The owners and operators of{" "}
            <strong className="text-foreground">{SITE_CONFIG.name}</strong> are
            not the primary producer (as defined in 18 U.S.C. § 2257) of any
            visual content available on this Website. All records mandated under
            18 U.S.C. Section 2257 and 28 C.F.R. Part 75 are maintained by the
            respective primary producers of said material.
          </p>
        </div>

        {/* Section 1: Exemption under 28 C.F.R. 75 */}
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
            <FileText className="w-4 h-4 text-primary" />
            1. Exemption Provisions (28 C.F.R. Part 75)
          </h2>
          <p>
            Other visual depictions displayed on{" "}
            <strong className="text-foreground">{SITE_CONFIG.domain}</strong>{" "}
            are exempt from the recordkeeping provisions of 18 U.S.C. § 2257 and
            28 C.F.R. Part 75 because said visual depictions do not consist of
            depictions of conduct specifically listed in 18 U.S.C. § 2257(h)(1)
            or (2)(A) through (D).
          </p>
          <p>
            Such materials consist merely of non-sexually explicit nudity,
            depictions of simulated sexual conduct, or are otherwise exempt
            because the visual depictions were produced prior to July 3, 1995,
            or by exempted third-party entities.
          </p>
        </section>

        {/* Section 2: Exemption Breakdown Grid */}
        <section className="space-y-4">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-primary" />
              2. Core Compliance Standards
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground">
              {SITE_CONFIG.name} strictly abides by federal guidelines and
              enforcement protocols:
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            {EXEMPTION_POINTS.map((item) => (
              <div
                key={item.step}
                className="p-4 rounded-xl bg-card border border-border space-y-1.5"
              >
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center shrink-0">
                    {item.step}
                  </span>
                  <h2 className="font-semibold text-foreground text-sm">
                    {item.title}
                  </h2>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed pl-7">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Section 3: Abuse & Reporting Box */}
        <section className="space-y-3 p-5 rounded-2xl bg-destructive/5 border border-destructive/20 text-foreground">
          <div className="flex items-center gap-2 text-destructive font-bold text-base">
            <AlertTriangle className="w-5 h-5 shrink-0" />
            <span>3. Reporting Inappropriate or Unlawful Content</span>
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">
            {SITE_CONFIG.name} allows content to be flagged as inappropriate.
            Should any content be flagged as illegal, unlawful, harassing,
            harmful, or offensive, our compliance team shall review and remove
            it from the site without delay.
          </p>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Users who come across such content are strongly urged to utilize our{" "}
            <Link
              href="/contact"
              className="text-foreground font-semibold underline underline-offset-2 hover:text-primary transition-colors"
            >
              Contact Form
            </Link>{" "}
            or click the <strong>&quot;Flag / Report&quot;</strong> button under
            the media player to notify us immediately.
          </p>
        </section>

        {/* Section 4: Contact Officer Card */}
        <section className="pt-6 border-t border-border">
          <div className="p-6 rounded-2xl bg-card border border-border flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="space-y-1.5 text-center sm:text-left">
              <h2 className="text-base font-bold text-foreground flex items-center gap-2 justify-center sm:justify-start">
                <Mail className="w-4 h-4 text-primary" /> Compliance & 2257
                Inquiries
              </h2>
              <p className="text-xs text-muted-foreground max-w-md">
                For questions regarding 18 U.S.C. 2257 compliance, record
                custodian location, or abuse reports, reach out to our team.
              </p>
              <p className="text-xs font-medium text-foreground pt-1">
                Compliance Contact:{" "}
                <a
                  href={`mailto:${SITE_CONFIG.privacyEmail}?subject=18%20USC%202257%20Inquiry`}
                  className="text-primary underline underline-offset-2"
                >
                  {SITE_CONFIG.privacyEmail}
                </a>
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-2 shrink-0 w-full sm:w-auto">
              <a
                href={`mailto:${SITE_CONFIG.privacyEmail}?subject=18%20USC%202257%20Inquiry`}
                className="px-4 py-2.5 rounded-lg bg-primary text-primary-foreground font-medium text-xs text-center hover:opacity-90 transition-opacity flex items-center justify-center gap-1.5"
              >
                <span>Email Desk</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <Link
                href="/contact"
                className="px-4 py-2.5 rounded-lg bg-muted text-foreground border border-border font-medium text-xs text-center hover:bg-muted/80 transition-colors"
              >
                Contact Form
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
