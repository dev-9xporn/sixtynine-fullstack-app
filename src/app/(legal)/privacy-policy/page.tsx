import React from "react";
import type { Metadata } from "next";
import { ShieldCheck, Mail, AlertTriangle, Lock, ChevronRight } from "lucide-react";
import { SITE_CONFIG } from "@/constants/siteConfig";
import Link from "next/link";
import { constructMetadata } from "@/utils/seo";

export const metadata: Metadata = constructMetadata({
  title: "Privacy Policy",
  description: `Learn how ${SITE_CONFIG.name} collects, processes, stores, and protects your personal data and privacy rights.`,
  path: "/privacy-policy",
  keywords: [
    `${SITE_CONFIG.name} privacy policy`,
    "data protection policy",
    "user privacy rights",
    "cookie policy",
  ],
});

export default function PrivacyPolicyPage() {
  return (
    <div className="max-w-4xl mx-auto py-6 sm:py-10">
      {/* Breadcrumb Header Standard for all legal pages */}
      <div className="flex items-center gap-2 text-xs sm:text-sm text-muted-foreground mb-3">
        <Link href="/" className="hover:text-foreground transition-colors">
          Home
        </Link>
       <ChevronRight className="h-3.5 w-3.5" />
        <span className="text-foreground font-medium">Privacy Policy</span>
      </div>
      {/* Page Header */}
      <div className="space-y-4 pb-8 border-b border-border">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold">
          <ShieldCheck className="w-4 h-4" /> Legal & Privacy
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
          Privacy Policy
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground">
          Last Modified: {SITE_CONFIG.lastUpdated}
        </p>
      </div>

      {/* Main Legal Content */}
      <div className="mt-8 space-y-10 text-sm leading-relaxed text-muted-foreground">
        {/* Section 1: Introduction */}
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
            1. Introduction
          </h2>
          <p>
            Please read this Privacy Policy carefully, as your access to{" "}
            <span className="font-medium text-foreground">
              {SITE_CONFIG.domain}
            </span>{" "}
            signifies that you have read, understood, and agreed to all terms of
            this policy. If you do not agree with any part of this privacy
            policy or our terms, please do not access or continue to use our
            Website or submit your personal data.
          </p>
          <p>
            We respect your privacy and are committed to protecting your
            personal information. We collect, process, and store personal data
            to the extent necessary to provide users with our service.
          </p>

          <div className="p-4 rounded-xl bg-card border border-border space-y-2 text-xs">
            <p className="font-semibold text-foreground">
              This Privacy Policy applies to information collected:
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li>
                On {SITE_CONFIG.name} ({SITE_CONFIG.domain}).
              </li>
              <li>
                In emails, messages, and other communications between you and
                this Website.
              </li>
              <li>
                When you interact with our advertising on third-party websites
                and networks containing links to this policy.
              </li>
            </ul>
          </div>
        </section>

        {/* Section 2: General Terms */}
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-foreground">
            2. General Terms
          </h2>
          <p>
            The parties referred to in this policy are{" "}
            <strong className="text-foreground">
              {SITE_CONFIG.legalEntity}
            </strong>{" "}
            (&quot;we&quot;, &quot;us&quot;, or &quot;our&quot;) as the operator
            and controller of the Website, and <strong>You</strong>, the User of
            this site.
          </p>
          <p>
            This Privacy Policy describes how we use information received about
            You when You visit Our Site or when You subscribe to or use Our
            online services.
          </p>
        </section>

        {/* Section 3: Information We Collect */}
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-foreground">
            3. Personal Information That We Collect
          </h2>
          <p>
            We collect information depending on your level of interaction with
            our platform:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="p-4 rounded-xl bg-card border border-border space-y-1">
              <h2 className="font-semibold text-foreground text-sm">
                Registered Members
              </h2>
              <p className="text-xs">
                Users who interact via registration (e.g., uploading content or
                commenting). Requires a valid email address and username.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-card border border-border space-y-1">
              <h2 className="font-semibold text-foreground text-sm">
                Browsers / Visitors
              </h2>
              <p className="text-xs">
                Unregistered users. Data collected is restricted to cookies,
                analytics devices, IP addresses, and referral URLs.
              </p>
            </div>
          </div>
        </section>

        {/* Section 4: How We Collect Data */}
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-foreground">
            4. How We Collect Data
          </h2>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong className="text-foreground">Passive Collection:</strong>{" "}
              We use cookies and analytics tools to gather session data, IP
              addresses, and geographic location to optimize user experience.
            </li>
            <li>
              <strong className="text-foreground">Active Collection:</strong> We
              collect details provided during registration or profile
              management, such as username, email address, or billing details
              when required.
            </li>
          </ul>
        </section>

        {/* Section 5: How We Use Your Data */}
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-foreground">
            5. Purposes for Using Your Personal Information
          </h2>
          <p>We use collected data for the following essential operations:</p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong>Provision of Services:</strong> Verifying eligibility,
              displaying personalized content, and presenting interactive
              features.
            </li>
            <li>
              <strong>Customer Management:</strong> Account support,
              subscription management, renewal alerts, and system updates.
            </li>
            <li>
              <strong>Analytics & Performance:</strong> Monitoring aggregate
              metrics, demographic patterns, and unique visitor counts.
            </li>
            <li>
              <strong>Security & Compliance:</strong> Preventing fraud,
              detecting illegal activity, and ensuring compliance with
              regulatory obligations.
            </li>
          </ul>
        </section>

        {/* Section 6: Disclosure of Information */}
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-foreground">
            6. Disclosure of Your Personal Information
          </h2>
          <p>
            We do not sell or disclose your Personal Information, except to
            corporate group members for operational reasons, legal successors
            during business restructuring, or law enforcement entities when
            required by applicable law or legal process.
          </p>
        </section>

        {/* Section 7: Minor Policy */}
        <section className="space-y-3 p-5 rounded-2xl bg-destructive/5 border border-destructive/20 text-foreground">
          <h2 className="text-lg font-bold flex items-center gap-2 text-destructive">
            <AlertTriangle className="w-5 h-5 shrink-0" />
            7. Our Policy Towards Minors
          </h2>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Our Website is strictly not directed to persons under the age of 18,
            and we do not knowingly collect Personal Information from minors. If
            you become aware that a minor has provided us with personal data,
            please contact us immediately at{" "}
            <a
              href={`mailto:${SITE_CONFIG.privacyEmail}`}
              className="text-foreground underline underline-offset-2 hover:text-primary transition-colors"
            >
              {SITE_CONFIG.privacyEmail}
            </a>
            . If we identify minor data, we take immediate steps to terminate
            the account and purge all associated records.
          </p>
        </section>

        {/* Section 8: Your Rights */}
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
            <Lock className="w-4 h-4 text-primary" />
            8. Your Data Protection Rights
          </h2>
          <p>
            Subject to local regulations (such as GDPR), you maintain rights
            including:
          </p>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-1">
            <li className="p-2.5 rounded bg-card border border-border">
              Right to Access your held data
            </li>
            <li className="p-2.5 rounded bg-card border border-border">
              Right to Rectification of errors
            </li>
            <li className="p-2.5 rounded bg-card border border-border">
              Right to Erasure (&quot;Right to be Forgotten&quot;)
            </li>
            <li className="p-2.5 rounded bg-card border border-border">
              Right to Object & Restrict Processing
            </li>
          </ul>
        </section>

        {/* Section 9: Contact */}
        <section className="pt-6 border-t border-border">
          <div className="p-6 rounded-2xl bg-card border border-border flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="space-y-1 text-center sm:text-left">
              <h2 className="text-base font-bold text-foreground flex items-center gap-2 justify-center sm:justify-start">
                <Mail className="w-4 h-4 text-primary" /> Privacy Inquiries
              </h2>
              <p className="text-xs text-muted-foreground">
                Have questions or need to request account deletion?
              </p>
            </div>
            <a
              href={`mailto:${SITE_CONFIG.privacyEmail}`}
              className="px-4 py-2 rounded-lg bg-primary text-primary-foreground font-medium text-xs hover:opacity-90 transition-opacity shrink-0"
            >
              Contact Privacy Team
            </a>
          </div>
        </section>
      </div>
    </div>
  );
}
