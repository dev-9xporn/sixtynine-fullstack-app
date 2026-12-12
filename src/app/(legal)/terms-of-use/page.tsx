import type { Metadata } from "next";
import Link from "next/link";
import { ShieldAlert, FileText, ChevronRight } from "lucide-react";
import { SITE_CONFIG } from "@/constants/siteConfig";
import { constructMetadata } from "@/utils/seo";

export const metadata: Metadata = constructMetadata({
  title: "Terms & Conditions",
  description: `Terms and Conditions, 18+ age restrictions, and viewer guidelines governing the use of ${SITE_CONFIG.name} video streaming services.`,
  path: "/terms",
  keywords: [
    `${SITE_CONFIG.name} terms of use`,
    "terms and conditions",
    "streaming terms of service",
    "18+ age restriction policy",
  ],
});

const SECTIONS = [
  { id: "age-restriction", title: "1. Age Limit (18+ Only)" },
  { id: "service-provision", title: "2. Streaming Service Availability" },
  { id: "access-license", title: "3. Access & Content Viewing License" },
  { id: "user-conduct", title: "4. Viewer Conduct & Responsibilities" },
  { id: "copyright-policy", title: "5. Copyright & DMCA" },
  { id: "third-party", title: "6. External Links & Ads" },
  { id: "privacy", title: "7. Privacy Policy" },
  { id: "termination", title: "8. Account & Access Termination" },
  { id: "disclaimers", title: "9. Disclaimer of Warranties" },
  { id: "liability", title: "10. Limitation of Liability" },
  { id: "indemnification", title: "11. Indemnification" },
  { id: "contact", title: "12. Contact Us" },
];

export default function TermsPage() {
  return (
    <div className="max-w-7xl mx-auto py-6 sm:py-10">
      {/* Header Section */}
      <div className="border-b border-border pb-8 mb-8">
        <div className="flex items-center gap-2 text-sm text-muted-foreground mb-3">
          <Link href="/" className="hover:text-foreground transition-colors">
            Home
          </Link>
          <ChevronRight className="h-4 w-4" />
          <span className="text-foreground font-medium">Terms of Use</span>
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl md:text-5xl text-foreground">
          Terms & Conditions
        </h1>
        <p className="mt-3 text-sm sm:text-base text-muted-foreground max-w-3xl">
          Last updated: {SITE_CONFIG.lastUpdated}. Please read these terms
          carefully before accessing or watching video content on{" "}
          {SITE_CONFIG.name}.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Table of Contents / Sidebar */}
        <aside className="lg:col-span-4 xl:col-span-3">
          <div className="sticky top-20 p-5 rounded-xl border border-border bg-card text-card-foreground shadow-sm">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-4 flex items-center gap-2">
              <FileText className="h-4 w-4" /> Table of Contents
            </h2>
            <nav className="flex flex-col gap-1 text-sm">
              {SECTIONS.map((section) => (
                <a
                  key={section.id}
                  href={`#${section.id}`}
                  className="px-2.5 py-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-all"
                >
                  {section.title}
                </a>
              ))}
            </nav>
          </div>
        </aside>

        {/* Main Terms Content */}
        <main className="lg:col-span-8 xl:col-span-9 space-y-10 text-foreground/90 leading-relaxed text-sm sm:text-base">
          {/* Introduction Box */}
          <div className="p-5 rounded-xl bg-muted/50 border border-border space-y-3">
            <p className="font-medium text-foreground">
              These Terms and Conditions constitute a legally binding agreement
              between you and {SITE_CONFIG.legalEntity} (operating{" "}
              {SITE_CONFIG.domain}).
            </p>
            <p className="text-muted-foreground text-xs sm:text-sm">
              By accessing or streaming content from {SITE_CONFIG.name}, you
              agree to comply with all conditions in these Terms. If you do not
              agree to any provision, you must stop using our video service
              immediately.
            </p>
          </div>

          {/* 1. Age Limit */}
          <section id="age-restriction" className="scroll-mt-24 space-y-3">
            <div className="flex items-center gap-2 text-destructive">
              <ShieldAlert className="h-5 w-5 shrink-0" />
              <h2 className="text-xl font-bold tracking-tight text-foreground">
                1. Age Limit (18+ Adult Content Warning)
              </h2>
            </div>
            <p>
              You represent and warrant that you are at least{" "}
              <strong>18 years of age</strong> (or the legal age of majority in
              your jurisdiction) to view content on {SITE_CONFIG.domain}.
            </p>
            <p className="text-muted-foreground text-xs sm:text-sm">
              If you are under 18 years of age, you are strictly prohibited from
              accessing, watching, or streaming any media on this site and must
              exit immediately.
            </p>
          </section>

          {/* 2. Provision and Modification */}
          <section id="service-provision" className="scroll-mt-24 space-y-3">
            <h2 className="text-xl font-bold tracking-tight text-foreground">
              2. Streaming Service Availability
            </h2>
            <p>
              This website provides online video streaming for personal
              entertainment and watching purposes only. We do not sell any
              physical products or merchandise.
            </p>
            <p className="text-muted-foreground">
              The video service is provided on an{" "}
              <strong>&quot;AS IS&quot;</strong> and{" "}
              <strong>&quot;AS AVAILABLE&quot;</strong> basis.{" "}
              {SITE_CONFIG.name} reserves the right to modify, add, remove, or
              discontinue any video content at any time without prior notice.
            </p>
          </section>

          {/* 3. Access & Viewing License */}
          <section id="access-license" className="scroll-mt-24 space-y-4">
            <h2 className="text-xl font-bold tracking-tight text-foreground">
              3. Access & Content Viewing License
            </h2>
            <div className="space-y-2">
              <h2 className="font-semibold text-foreground">
                A. Personal Viewing License
              </h2>
              <p>
                We grant you a non-exclusive, non-transferable, personal license
                to stream and watch videos on {SITE_CONFIG.domain} for private,
                non-commercial use only.
              </p>
            </div>
            <div className="space-y-2">
              <h2 className="font-semibold text-foreground">
                B. Restrictions on Video Content
              </h2>
              <p className="text-muted-foreground text-xs sm:text-sm">
                You are strictly forbidden to download, re-upload, record,
                redistribute, broadcast, or commercialize any video stream from
                this platform without prior written consent from{" "}
                {SITE_CONFIG.legalEntity}.
              </p>
            </div>
          </section>

          {/* 4. Viewer Conduct */}
          <section id="user-conduct" className="scroll-mt-24 space-y-3">
            <h2 className="text-xl font-bold tracking-tight text-foreground">
              4. Viewer Conduct & Prohibitions
            </h2>
            <p>
              When using our video player and site features, you agree to
              maintain lawful and respectful behavior.
            </p>
            <ul className="list-disc pl-5 space-y-2 text-muted-foreground marker:text-foreground">
              <li>
                You agree not to use automated bots, scrapers, or video rippers
                to fetch video media streams from {SITE_CONFIG.domain}.
              </li>
              <li>
                You agree not to attempt to bypass video playback restrictions,
                token authentications, or DRM protections.
              </li>
              <li>
                <strong>Zero Tolerance Policy:</strong> Any depiction of
                non-consensual content or minors is strictly banned. Violations
                are reported immediately to relevant law enforcement agencies.
              </li>
            </ul>
          </section>

          {/* 5. Copyright */}
          <section id="copyright-policy" className="scroll-mt-24 space-y-3">
            <h2 className="text-xl font-bold tracking-tight text-foreground">
              5. Copyright & DMCA Compliance
            </h2>
            <p>
              We respect copyright laws and enforce strict removal policies for
              unauthorized video content under the Digital Millennium Copyright
              Act (DMCA).
            </p>
            <p>
              To file a copyright takedown request regarding a hosted video,
              please use our{" "}
              <Link
                href="/dmca"
                className="text-primary underline font-medium hover:opacity-80"
              >
                DMCA Takedown Notice Page
              </Link>
              .
            </p>
          </section>

          {/* 6. External Links */}
          <section id="third-party" className="scroll-mt-24 space-y-3">
            <h2 className="text-xl font-bold tracking-tight text-foreground">
              6. External Links & Advertisements
            </h2>
            <p className="text-muted-foreground">
              Our streaming player or pages may display third-party
              advertisements or links. We do not control, endorse, or accept
              liability for third-party advertising content or external
              websites.
            </p>
          </section>

          {/* 7. Privacy */}
          <section id="privacy" className="scroll-mt-24 space-y-3">
            <h2 className="text-xl font-bold tracking-tight text-foreground">
              7. Privacy Policy
            </h2>
            <p>
              Your streaming sessions and privacy are protected. Please refer to
              our{" "}
              <Link
                href="/privacy-policy"
                className="text-primary underline font-medium hover:opacity-80"
              >
                Privacy Policy
              </Link>{" "}
              to understand how technical data and cookies are handled.
            </p>
          </section>

          {/* 8. Termination */}
          <section id="termination" className="scroll-mt-24 space-y-3">
            <h2 className="text-xl font-bold tracking-tight text-foreground">
              8. Account & Access Termination
            </h2>
            <p className="text-muted-foreground">
              We reserve the right to restrict or block your IP address and
              access to video playback at our sole discretion, without notice,
              if these Terms are violated.
            </p>
          </section>

          {/* 9 & 10. Disclaimers & Limitations */}
          <section id="disclaimers" className="scroll-mt-24 space-y-3">
            <h2 className="text-xl font-bold tracking-tight text-foreground">
              9. Disclaimer of Warranties & Limitation of Liability
            </h2>
            <div className="p-4 rounded-lg bg-card border border-border text-xs sm:text-sm font-mono text-muted-foreground space-y-2">
              <p>
                THE SERVICE IS PROVIDED &quot;AS IS&quot; WITHOUT WARRANTY OF
                ANY KIND, EXPRESS OR IMPLIED. WE DO NOT GUARANTEE UNINTERRUPTED
                OR ERROR-FREE VIDEO STREAMING ON{" "}
                {SITE_CONFIG.domain.toUpperCase()}.
              </p>
              <p>
                IN NO EVENT SHALL {SITE_CONFIG.legalEntity.toUpperCase()} OR
                HOSTING PROVIDERS BE LIABLE FOR DIRECT, INDIRECT, INCIDENTAL, OR
                CONSEQUENTIAL DAMAGES RESULTING FROM YOUR USE OR INABILITY TO
                USE THE VIDEO STREAMING SERVICE.
              </p>
            </div>
          </section>

          {/* 11. Indemnification */}
          <section id="indemnification" className="scroll-mt-24 space-y-3">
            <h2 className="text-xl font-bold tracking-tight text-foreground">
              11. Indemnification
            </h2>
            <p className="text-muted-foreground">
              You agree to hold harmless and indemnify {SITE_CONFIG.name} and
              its operators from any third-party claims or damages resulting
              from your unauthorized viewing, redistribution, or breach of these
              Terms.
            </p>
          </section>

          {/* 12. Contacting Us */}
          <section
            id="contact"
            className="scroll-mt-24 space-y-3 pt-4 border-t border-border"
          >
            <h2 className="text-xl font-bold tracking-tight text-foreground">
              12. Contact Us
            </h2>
            <p>
              If you have any questions regarding these Terms & Conditions,
              please contact us at{" "}
              <a
                href={`mailto:${SITE_CONFIG.contactEmail}`}
                className="text-primary font-medium underline hover:opacity-80"
              >
                {SITE_CONFIG.contactEmail}
              </a>{" "}
              or via our{" "}
              <Link
                href="/contact"
                className="text-primary font-medium underline hover:opacity-80"
              >
                Contact Page
              </Link>
              .
            </p>
          </section>
        </main>
      </div>
    </div>
  );
}
