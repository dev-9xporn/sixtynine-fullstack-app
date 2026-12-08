"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShieldAlert, ExternalLink } from "lucide-react";
import { SITE_CONFIG } from "@/constants/siteConfig";

const STORAGE_KEY = "age_verified_18_plus";
const STORAGE_EVENT = "age-verification-change";

// Legal and compliance routes accessible before confirming age verification
const EXEMPT_LEGAL_PATHS = new Set([
  "/terms",
  "/privacy",
  "/dmca",
  "/2257",
  "/disclaimer",
  "/contact",
]);

const BOT_UA_PATTERN =
  /bot|googlebot|bingbot|yandex|baiduspider|duckduckbot|slurp|facebot|ia_archiver|google-inspectiontool|adsbot|mediapartners/i;

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(STORAGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(STORAGE_EVENT, callback);
  };
}

/**
 * Checks whether the current client is an automated search crawler/headless renderer
 * or a human visitor who hasn't verified their age yet.
 */
function getClientSnapshot(): boolean {
  if (typeof navigator !== "undefined") {
    // Bypass automated headless renderers (e.g. Googlebot WRS, Inspection Tool) & crawlers
    if (
      navigator.webdriver === true ||
      BOT_UA_PATTERN.test(navigator.userAgent)
    ) {
      return false;
    }
  }

  try {
    return localStorage.getItem(STORAGE_KEY) !== "true";
  } catch {
    // In strict privacy/incognito browsers where localStorage throws, show modal to humans
    return true;
  }
}

/**
 * Keeps initial SSR HTML clean so search crawlers index the full page immediately.
 */
function getServerSnapshot(): boolean {
  return false;
}

export function AgeVerificationModal() {
  const pathname = usePathname();
  const confirmButtonRef = useRef<HTMLButtonElement>(null);

  const isUnverified = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot,
  );

  const isExemptRoute = pathname ? EXEMPT_LEGAL_PATHS.has(pathname) : false;
  const isOpen = isUnverified && !isExemptRoute;

  useEffect(() => {
    // Remove pre-hydration class once React has mounted the modal state
    document.documentElement.classList.remove("age-gate-pending");

    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    confirmButtonRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  const handleConfirm = () => {
    try {
      localStorage.setItem(STORAGE_KEY, "true");
    } catch {
      // Ignore storage errors in strict private browsing modes
    }
    document.documentElement.classList.remove("age-gate-pending");
    window.dispatchEvent(new Event(STORAGE_EVENT));
  };

  const handleExit = () => {
    window.location.replace("https://www.google.com");
  };

  if (!isOpen) return null;

  return (
    <div
      data-age-gate="true"
      role="dialog"
      aria-modal="true"
      aria-labelledby="age-gate-title"
      aria-describedby="age-gate-description"
      className="fixed inset-0 z-100 flex items-center justify-center overflow-y-auto bg-black/85 p-4 backdrop-blur-md"
    >
      <div className="my-auto w-full max-w-lg overflow-hidden rounded-2xl border border-border/70 bg-card text-card-foreground shadow-2xl">
        {/* Top Accent Bar */}
        <div className="h-1.5 w-full bg-linear-to-r from-destructive via-red-500 to-destructive" />

        <div className="space-y-5 p-5 sm:p-7">
          {/* Modal Header */}
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-destructive/30 bg-destructive/15 text-destructive">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <div className="flex flex-col items-start space-y-0.5 text-left">
              <span className="text-xs font-semibold tracking-wide text-destructive uppercase">
                18+ Adult Content Warning
              </span>
              <h2
                id="age-gate-title"
                className="text-lg font-bold tracking-tight text-foreground sm:text-xl"
              >
                Welcome to {SITE_CONFIG.name}
              </h2>
            </div>
          </div>

          {/* Age Restriction Notice */}
          <div
            id="age-gate-description"
            className="space-y-3 text-[13px] leading-relaxed text-muted-foreground sm:text-sm"
          >
            <p>
              This website contains age-restricted adult content, including
              sexually explicit videos and imagery intended strictly for mature
              audiences.
            </p>
            <p>
              If you are under{" "}
              <span className="font-semibold text-foreground">
                18 years old
              </span>{" "}
              (or below the legal age of majority in your country or region), or
              if adult material offends you,{" "}
              <span className="font-semibold text-foreground">
                please do not enter this site
              </span>
              .
            </p>
          </div>

          {/* Terms Agreement Notice */}
          <div className="rounded-xl border border-border/60 bg-muted/40 p-3.5 text-[13px] text-muted-foreground">
            By clicking{" "}
            <strong className="text-foreground">
              &ldquo;I am 18+ — Enter&rdquo;
            </strong>
            , you confirm that you are at least 18 years of age and agree to our{" "}
            <Link
              href="/terms"
              className="font-medium text-foreground underline underline-offset-4 transition-colors hover:text-destructive"
            >
              Terms of Service
            </Link>
            .
          </div>

          {/* Primary & Exit Action Buttons */}
          <div className="grid grid-cols-1 gap-2.5 pt-1 sm:grid-cols-2">
            <button
              ref={confirmButtonRef}
              type="button"
              onClick={handleConfirm}
              className="w-full cursor-pointer rounded-xl bg-primary px-4 py-2.5 text-[13px] font-semibold text-primary-foreground shadow-sm transition-all hover:bg-primary/90 active:scale-[0.99] sm:text-sm"
            >
              I am 18+ — Enter
            </button>
            <button
              type="button"
              onClick={handleExit}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-border bg-background px-4 py-2.5 text-[13px] font-medium text-foreground transition-colors hover:bg-muted sm:text-sm"
            >
              <span>Under 18 — Leave</span>
              <ExternalLink className="h-3.5 w-3.5 opacity-70" />
            </button>
          </div>

          {/* RTA Parental Control Compliance Footer */}
          <div className="flex items-center justify-between gap-3 border-t border-border/50 pt-3 text-[13px] text-muted-foreground">
            <span>Parental controls supported</span>
            <span className="font-mono font-bold tracking-wider text-foreground/70">
              RTA-5042-1996-1400-1577-RTA
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}