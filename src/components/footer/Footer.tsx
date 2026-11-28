import Link from "next/link";
import { Shield, Globe, Lock } from "lucide-react";
import { NavbarLogo } from "../navbar/NavbarLogo";
import { FOOTER_ITEMS, NAV_ITEMS } from "@/constants/navigation";
import { SITE_CONFIG } from "@/constants/siteConfig";

/**
 * Global Site Footer (Server Component)
 * Renders brand identity, primary explore routes, legal/2257 compliance links,
 * RTA/18+ notices, and copyright information.
 */
export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="mt-auto w-full border-t border-border/40 bg-background/95 text-foreground">
      <div className="container mx-auto px-4 py-10 sm:px-6 lg:px-8">
        {/* Primary Footer Grid */}
        <div className="grid grid-cols-1 gap-8 border-b border-border/40 pb-10 md:grid-cols-12 lg:gap-12">
          {/* 1. Brand Overview & Compliance Badges */}
          <div className="space-y-4 md:col-span-5">
            <NavbarLogo />
            <p className="max-w-sm text-[13px] leading-relaxed text-muted-foreground/90">
              Premium adult video streaming platform. Delivering ultra-fast HLS
              streaming with full high-definition content.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <span className="inline-flex items-center gap-1.5 rounded-md border border-border/60 bg-muted/60 px-2.5 py-1 text-[13px] font-medium text-muted-foreground">
                <Shield
                  aria-hidden="true"
                  className="h-3.5 w-3.5 text-emerald-500"
                />
                RTA Certified
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-md border border-border/60 bg-muted/60 px-2.5 py-1 text-[13px] font-medium text-muted-foreground">
                <Lock
                  aria-hidden="true"
                  className="h-3.5 w-3.5 text-amber-500"
                />
                18+ Adult Content
              </span>
            </div>
          </div>

          {/* 2. Primary Explore Navigation */}
          <nav aria-label="Footer Explore" className="space-y-3 md:col-span-3">
            <h2 className="text-[13px] font-semibold tracking-wider text-muted-foreground uppercase">
              Explore
            </h2>
            <ul className="space-y-2 text-[13px] font-medium">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.path}>
                    <Link
                      href={item.path}
                      className="inline-flex items-center gap-2 py-0.5 text-muted-foreground/80 transition-colors hover:text-foreground"
                    >
                      {Icon && (
                        <Icon
                          aria-hidden="true"
                          className="h-3.5 w-3.5 text-primary/80"
                        />
                      )}
                      <span>{item.title}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* 3. Legal & 2257 Compliance Links */}
          <nav
            aria-label="Legal and Compliance"
            className="space-y-3 md:col-span-4"
          >
            <h2 className="text-[13px] font-semibold tracking-wider text-muted-foreground uppercase">
              Legal &amp; 2257 Compliance
            </h2>
            <ul className="grid grid-cols-2 gap-2 text-[13px] font-medium">
              {FOOTER_ITEMS.map((item) => (
                <li key={item.path}>
                  <Link
                    href={item.path}
                    className="inline-block py-0.5 text-muted-foreground/80 transition-colors hover:text-foreground"
                  >
                    {item.title}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        {/* 18 U.S.C. 2257 & Adult Content Disclaimer */}
        <div className="max-w-5xl space-y-1.5 border-b border-border/40 py-6 text-left text-[13px] leading-relaxed text-muted-foreground/75">
          <p>
            <strong className="font-semibold text-muted-foreground">
              18+ Notice:
            </strong>{" "}
            This website contains adult material. All models appearing on this
            site were 18 years of age or older at the time of production.
          </p>
          <p>
            Records required pursuant to 18 U.S.C. 2257 and 28 CFR 75 are stored
            with the designated record keeper. Zero-tolerance for non-consensual
            media.
          </p>
        </div>

        {/* Bottom Copyright & Platform Info Bar */}
        <div className="flex flex-col items-center justify-between gap-4 pt-6 text-[13px] text-muted-foreground/80 sm:flex-row">
          <p>
            &copy; {currentYear} {SITE_CONFIG.name}. All rights reserved.
          </p>

          <div className="flex items-center gap-4 text-[13px]">
            <span className="inline-flex items-center gap-1.5">
              <Globe aria-hidden="true" className="h-3.5 w-3.5" />
              English
            </span>
            <span aria-hidden="true">&bull;</span>
            <span>Parental Control</span>
          </div>
        </div>
      </div>
    </footer>
  );
}