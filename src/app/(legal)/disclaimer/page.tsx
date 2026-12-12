import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  ShieldAlert,
  Server,
  Scale,
  Lock,
  FileCheck2,
  Mail,
  ChevronRight,
} from "lucide-react";
import { SITE_CONFIG } from "@/constants/siteConfig";
import { constructMetadata } from "@/utils/seo";

export const metadata: Metadata = constructMetadata({
  title: "Disclaimer & Legal Notice",
  description: `Legal disclaimer regarding third-party hosted content, liability limitations, copyright notices, and 18+ age restrictions on ${SITE_CONFIG.name}.`,
  path: "/disclaimer",
  keywords: [
    `${SITE_CONFIG.name} disclaimer`,
    "legal notice",
    "third-party content disclaimer",
    "parental advisory notice",
  ],
});

export default function DisclaimerPage() {
  return (
    <div className="max-w-4xl mx-auto py-6 sm:py-10">
      {/* Page Header */}
      <div className="space-y-4 pb-8 border-b border-border">
        <div className="flex items-center gap-2 text-xs sm:text-sm text-muted-foreground">
          <Link href="/" className="hover:text-foreground transition-colors">
            Home
          </Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="text-foreground font-medium">Disclaimer</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
          Disclaimer & Legal Notice
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground">
          Last Updated: {SITE_CONFIG.lastUpdated}
        </p>
      </div>

      {/* Main Content */}
      <div className="mt-8 space-y-10 text-sm leading-relaxed text-muted-foreground">
        {/* Hosting Disclaimer Callout */}
        <div className="p-5 rounded-2xl bg-card border border-border space-y-3 shadow-sm">
          <div className="flex items-center gap-2 text-foreground font-semibold">
            <Server className="w-5 h-5 text-primary shrink-0" />
            <span>Third-Party Content & External Hosting Disclaimer</span>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            <strong className="text-foreground">{SITE_CONFIG.name}</strong> is a
            content indexing and filtering platform designed to help users
            locate media hosted on third-party websites. All videos and images
            indexed on this site are hosted exclusively on external file servers
            and third-party platforms.
          </p>
          <p className="text-xs text-muted-foreground/90">
            {SITE_CONFIG.name} does not own, upload, or operate these external
            servers or websites, has no direct affiliation with them, and
            accepts no responsibility or liability for content hosted on
            third-party domains.
          </p>
        </div>

        {/* Section 1: Age Restriction */}
        <section
          id="age-restriction"
          className="space-y-3 p-5 rounded-2xl bg-destructive/5 border border-destructive/20 text-foreground"
        >
          <div className="flex items-center gap-2 text-destructive font-bold text-base">
            <ShieldAlert className="w-5 h-5 shrink-0" />
            <span>1. 18+ Age Restriction & Adult Content</span>
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">
            This website contains explicit adult material intended solely for
            mature audiences who are at least 18 years of age (or the legal age
            of majority in your jurisdiction). By accessing {SITE_CONFIG.domain}
            , you confirm that you are at least 18 years old and legally
            permitted to view adult content in your location. If you are under
            18, please exit immediately.
          </p>
          <p className="text-xs leading-relaxed text-muted-foreground">
            All acts depicted in indexed media are consensual and performed by
            consenting adult models aged 18 or older at the time of production.
          </p>
        </section>

        {/* Section 2: User Responsibility */}
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
            <Scale className="w-4 h-4 text-primary" />
            2. Legal Compliance & Viewer Responsibility
          </h2>
          <p>
            We are not responsible for any adult media files or external content
            you choose to consume. You assume full personal responsibility for
            the types of content you view daily.
          </p>
          <p>
            By using this website, you agree to comply with all applicable
            local, state, and national laws regarding adult content. You confirm
            that accessing adult material is legal in your jurisdiction.
          </p>
        </section>

        {/* Section 3: Parental Advisory */}
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
            <Lock className="w-4 h-4 text-primary" />
            3. Parental Advisory
          </h2>
          <p>
            {SITE_CONFIG.name} is strictly prohibited for individuals under 18.
            If you are a parent or guardian who believes a minor has accessed
            our website, please contact us immediately. We strongly encourage
            using parental control software (such as Net Nanny or CyberSitter)
            to block access to adult material.
          </p>
        </section>

        {/* Section 4: Copyright Takedown Policy */}
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
            <FileCheck2 className="w-4 h-4 text-primary" />
            4. Copyrighted Content & Removal Procedure
          </h2>
          <p>
            We do not host copyrighted video files on our servers. However, we
            offer a service to remove content links from our platform upon
            request by verified copyright owners.
          </p>

          <div className="p-4 rounded-xl bg-card border border-border space-y-3 text-xs">
            <p className="font-semibold text-foreground">
              Removal requests are valid only if you fulfill the following
              conditions:
            </p>
            <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
              <li>
                You or your organization are the authorized copyright holder of
                the content in question.
              </li>
              <li>
                You provide the exact URL(s) to the specific page/content on{" "}
                {SITE_CONFIG.domain}.
              </li>
              <li>
                You provide the complete name(s) and details of the copyrighted
                work.
              </li>
              <li>
                You send the request from a verifiable domain-associated email
                address.
              </li>
            </ul>
            <p className="text-muted-foreground pt-1">
              Compliant requests are handled promptly, typically within 1 to 4
              business days.
            </p>
          </div>
        </section>

        {/* Section 5: Legal Disclaimer Notice */}
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-foreground">
            5. Limitation of Liability & Updates
          </h2>
          <p>
            Information and media listings provided on {SITE_CONFIG.domain} are
            for entertainment purposes only. Any actions taken based on
            information presented on this site are at your own risk.
          </p>
          <p>
            This disclaimer is subject to change without prior notice. It is
            your responsibility to review this page periodically to stay
            informed about updates.
          </p>
        </section>

        {/* Contact Footer Card */}
        <section className="pt-6 border-t border-border">
          <div className="p-6 rounded-2xl bg-card border border-border flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="space-y-1 text-center sm:text-left">
              <h2 className="text-base font-bold text-foreground flex items-center gap-2 justify-center sm:justify-start">
                <Mail className="w-4 h-4 text-primary" /> Copyright or Legal
                Inquiries
              </h2>
              <p className="text-xs text-muted-foreground">
                To submit a takedown or legal inquiry, reach out to our team.
              </p>
            </div>
            <a
              href={`mailto:${SITE_CONFIG.contactEmail}`}
              className="px-4 py-2 rounded-lg bg-primary text-primary-foreground font-medium text-xs hover:opacity-90 transition-opacity shrink-0"
            >
              Contact Support
            </a>
          </div>
        </section>
      </div>
    </div>
  );
}
