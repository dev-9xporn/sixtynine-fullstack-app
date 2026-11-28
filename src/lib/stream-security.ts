import crypto from "crypto";
import { NextRequest } from "next/server";
import { SITE_CONFIG } from "@/constants/siteConfig";

/**
 * Generates a short deterministic SHA-256 fingerprint from the client's User-Agent
 * for lightweight anonymous rate-limiting and analytics deduplication.
 */
export function getClientUaHash(request: NextRequest): string {
  const userAgent = request.headers.get("user-agent") || "unknown";
  return crypto
    .createHash("sha256")
    .update(userAgent)
    .digest("hex")
    .slice(0, 16);
}

/**
 * Extracts a normalized URL origin (`protocol//host`) safely without throwing on malformed headers.
 */
function parseOrigin(rawUrl: string | null | undefined): string | null {
  if (!rawUrl) return null;
  try {
    return new URL(rawUrl).origin.toLowerCase();
  } catch {
    return null;
  }
}

/**
 * Validates that incoming API/media requests originate from the configured site origin.
 * Uses exact `URL.origin` matching to prevent subdomain-prefix spoofing (e.g., `example.com.evil.com`),
 * while permitting headerless browser subresource requests (such as `<track>` VTT subtitles).
 */
export function isValidReferer(request: NextRequest): boolean {
  const configuredUrl =
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    SITE_CONFIG.url;

  if (!configuredUrl || configuredUrl.includes("localhost")) return true;

  const expectedOrigin = parseOrigin(configuredUrl);
  if (!expectedOrigin) return true;

  const referer = request.headers.get("referer");
  const origin = request.headers.get("origin");

  // Browser `<track>` and certain media subresource requests omit Referer and Origin headers
  if (!referer && !origin) return true;

  const refererOrigin = parseOrigin(referer);
  if (refererOrigin && refererOrigin === expectedOrigin) return true;

  const requestOrigin = parseOrigin(origin);
  if (requestOrigin && requestOrigin === expectedOrigin) return true;

  return false;
}
