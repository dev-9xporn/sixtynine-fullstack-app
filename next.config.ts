import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

const nextConfig: NextConfig = {
  // Enable standalone output for minimal Docker production image
  output: "standalone",

  // 1. Hide the X-Powered-By header and disable browser source maps in production
  poweredByHeader: false,
  productionBrowserSourceMaps: false,

  // 2. Allow local network origins and Cloudflare Tunnels in development mode
  ...(isDev && {
    allowedDevOrigins: [
      "192.168.191.80",
      "192.168.191.80:3000",
      "127.0.0.1",
      "localhost:3000",
      "*.trycloudflare.com",
    ],
  }),

  // 3. Serve pre-optimized WebP assets directly from Cloudflare CDN edge
  // Bypasses VPS CPU re-encoding and saves VPS outbound bandwidth while maximizing LCP speed
  images: {
    unoptimized: true,
    qualities: [75, 90],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "cdn.9xporn.com",
        pathname: "/**",
      },
    ],
  },

  // 4. Enable React Compiler for automatic memoization and rendering optimization
  reactCompiler: true,

  // 5. Strip console.log in production builds (keep console.error and console.warn)
  compiler: {
    removeConsole: isDev ? false : { exclude: ["error", "warn"] },
  },

  // 6. Global security headers (prevent clickjacking, MIME-sniffing, XSS, and enforce HSTS)
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "X-Frame-Options",
            value: "SAMEORIGIN",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          ...(!isDev
            ? [
                {
                  key: "Strict-Transport-Security",
                  value: "max-age=63072000; includeSubDomains; preload",
                },
              ]
            : []),
        ],
      },
    ];
  },
};

export default nextConfig;
