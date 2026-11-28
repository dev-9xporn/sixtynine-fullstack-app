import Image from "next/image";
import Link from "next/link";
import { SITE_CONFIG } from "@/constants/siteConfig";

/**
 * Brand logo link navigating to the homepage with theme-aware SVG assets
 * and subtle hover/press elevation feedback.
 */
export function NavbarLogo() {
  const logoAlt = `${SITE_CONFIG.name} logo`;

  return (
    <Link
      href="/"
      aria-label={`${SITE_CONFIG.name} homepage`}
      className="group relative flex shrink-0 items-center rounded-xl px-1.5 py-1 [-webkit-tap-highlight-color:transparent] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] select-none active:scale-[0.94] focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:outline-none"
    >
      {/* Subtle ambient brand glow on hover and press */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -inset-1 rounded-xl bg-primary/0 blur-md transition-all duration-300 ease-out group-hover:bg-primary/15 group-active:bg-primary/25"
      />

      <div className="relative h-8 w-32 transform-gpu transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03] group-hover:brightness-105 group-active:scale-[0.97] md:h-9 md:w-36">
        {/* Light Theme Logo */}
        <Image
          src="/images/logo-dark.svg"
          alt={logoAlt}
          fill
          loading="eager"
          unoptimized
          sizes="(max-width: 768px) 128px, 144px"
          className="object-contain object-left transition-opacity duration-300 dark:hidden"
        />

        {/* Dark Theme Logo */}
        <Image
          src="/images/logo.svg"
          alt={logoAlt}
          fill
          loading="eager"
          unoptimized
          sizes="(max-width: 768px) 128px, 144px"
          className="hidden object-contain object-left transition-opacity duration-300 dark:block"
        />
      </div>
    </Link>
  );
}
