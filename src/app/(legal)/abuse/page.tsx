import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  ShieldAlert,
  AlertOctagon,
  FileText,
  Mail,
  ChevronRight,
  Scale,
  ExternalLink,
  CheckCircle2,
} from "lucide-react";
import { SITE_CONFIG } from "@/constants/siteConfig";
import { constructMetadata } from "@/utils/seo";

export const metadata: Metadata = constructMetadata({
  title: "Report Abuse & Legal Compliance",
  description: `Report illegal content, DMCA copyright infringements, 18 U.S.C. 2257 violations, or request immediate media removal on ${SITE_CONFIG.name}.`,
  path: "/abuse",
  keywords: [
    `${SITE_CONFIG.name} report abuse`,
    "content removal request",
    "report copyright infringement",
    "legal compliance report",
  ],
});

const ABUSE_CATEGORIES = [
  {
    title: "Copyright Infringement (DMCA)",
    desc: "Unauthorized distribution of copyrighted material. Verified copyright holders can request immediate link/media removal.",
  },
  {
    title: "Non-Consensual / Unlawful Content",
    desc: "Material uploaded without explicit consent or violating individual privacy rights. Requests are prioritized and handled urgently.",
  },
  {
    title: "Underage / Minor Depiction Concerns",
    desc: "Strict zero-tolerance policy against any depiction of minors or non-compliant 18 U.S.C. 2257 content. Immediate purge and ban enforcement.",
  },
  {
    title: "Malicious Links & Harassment",
    desc: "Spam, misleading links, harassment, or broken/malicious player embeds reported by our community members.",
  },
];

export default function AbusePage() {
  return (
    <div className="max-w-4xl mx-auto py-6 sm:py-10">
      {/* Page Header */}
      <div className="space-y-4 pb-8 border-b border-border">
        <div className="flex items-center gap-2 text-xs sm:text-sm text-muted-foreground">
          <Link href="/" className="hover:text-foreground transition-colors">
            Home
          </Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="text-foreground font-medium">Report Abuse</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
          Report Abuse & Legal Compliance
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground">
          Last Updated: {SITE_CONFIG.lastUpdated}
        </p>
      </div>

      {/* Main Content */}
      <div className="mt-8 space-y-10 text-sm leading-relaxed text-muted-foreground">
        {/* Zero Tolerance Callout Box */}
        <div className="p-5 rounded-2xl bg-destructive/5 border border-destructive/20 text-foreground space-y-3">
          <div className="flex items-center gap-2 text-destructive font-bold text-base">
            <AlertOctagon className="w-5 h-5 shrink-0" />
            <span>Zero-Tolerance Abuse & Content Policy</span>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            <strong className="text-foreground">{SITE_CONFIG.name}</strong>{" "}
            maintains a strict zero-tolerance policy regarding illegal,
            non-consensual, or non-compliant content. We respond expeditiously
            to all legitimate abuse, harassment, and copyright reports.
          </p>
          <p className="text-xs text-muted-foreground/90">
            If you believe any content on{" "}
            <strong className="text-foreground">{SITE_CONFIG.domain}</strong>{" "}
            violates applicable laws, your privacy rights, or copyright
            ownership, please submit a report immediately using our feedback
            form or contact email.
          </p>
        </div>

        {/* Section 1: Copyright Holders & DMCA */}
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
            <FileText className="w-4 h-4 text-primary" />
            1. Notice to Copyright Holders (DMCA)
          </h2>
          <p>
            <strong className="text-foreground">{SITE_CONFIG.name}</strong> is
            in full compliance with 17 U.S.C. § 512 and the Digital Millennium
            Copyright Act (&quot;DMCA&quot;). It is our official policy to
            respond to valid infringement notices and take appropriate removal
            actions under applicable intellectual property laws.
          </p>
          <p>
            If your copyrighted work is indexed or linked on{" "}
            {SITE_CONFIG.domain} without authorization, please submit a formal
            notice containing direct URLs to the infringing material. You can
            also review our complete{" "}
            <Link
              href="/dmca"
              className="text-primary font-medium underline underline-offset-2 hover:opacity-80"
            >
              DMCA Takedown Guidelines
            </Link>{" "}
            for full details.
          </p>
        </section>

        {/* Section 2: Illegal Content & Age Compliance */}
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
            <Scale className="w-4 h-4 text-primary" />
            2. Legal Content & 18 U.S.C. 2257 Compliance
          </h2>
          <p>
            All visual content indexed or submitted on {SITE_CONFIG.domain}{" "}
            undergoes moderation and complies with federal age-verification
            laws, including 18 U.S.C. § 2257. All actors, performers, and
            depicted models were at least 18 years of age at the time of
            production.
          </p>
          <p>
            If you suspect that any content on this site violates federal
            regulations or involves underage individuals, write to our site
            administrator immediately. Abuse reports concerning illegal material
            are given the highest priority and processed without delay.
          </p>
        </section>

        {/* Section 3: Abuse Report Categories */}
        <section className="space-y-4">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-primary" />
              3. Reportable Abuse Categories
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground">
              We process removal and investigation requests for the following
              categories:
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            {ABUSE_CATEGORIES.map((cat, idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl bg-card border border-border space-y-1.5"
              >
                <div className="flex items-center gap-2 text-foreground font-semibold text-sm">
                  <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                  <span>{cat.title}</span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed pl-6">
                  {cat.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Section 4: Contact Action Card */}
        <section className="pt-6 border-t border-border">
          <div className="p-6 rounded-2xl bg-card border border-border flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="space-y-1.5 text-center sm:text-left">
              <h2 className="text-base font-bold text-foreground flex items-center gap-2 justify-center sm:justify-start">
                <Mail className="w-4 h-4 text-primary" /> Submit an Abuse Report
              </h2>
              <p className="text-xs text-muted-foreground max-w-md">
                Please provide direct URLs and detailed descriptions of the
                content to ensure rapid removal.
              </p>
              <p className="text-xs font-medium text-foreground pt-1">
                Abuse Email:{" "}
                <a
                  href={`mailto:${SITE_CONFIG.privacyEmail}?subject=Abuse%20Report`}
                  className="text-primary underline underline-offset-2"
                >
                  {SITE_CONFIG.privacyEmail}
                </a>
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-2 shrink-0 w-full sm:w-auto">
              <a
                href={`mailto:${SITE_CONFIG.privacyEmail}?subject=Abuse%20Report`}
                className="px-4 py-2.5 rounded-lg bg-primary text-primary-foreground font-medium text-xs text-center hover:opacity-90 transition-opacity flex items-center justify-center gap-1.5"
              >
                <span>Email Administrator</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <Link
                href="/contact"
                className="px-4 py-2.5 rounded-lg bg-muted text-foreground border border-border font-medium text-xs text-center hover:bg-muted/80 transition-colors"
              >
                Feedback Form
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
