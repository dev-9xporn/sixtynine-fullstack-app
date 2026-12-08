import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/navbar/theme-provider";
import Navbar from "@/components/navbar/Navbar";
import Footer from "@/components/footer/Footer";
import { SITE_CONFIG } from "@/constants/siteConfig";
import { constructMetadata } from "@/utils/seo";
import { VisitorTracker } from "@/components/analytics/VisitorTracker";
import { InteractionHydrator } from "@/components/interactions/InteractionHydrator";
import { AgeVerificationModal } from "@/components/common/AgeVerificationModal";
import NextTopLoader from "nextjs-toploader";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

const baseUrl = SITE_CONFIG.url.replace(/\/+$/, "");

// 1. Base metadata generated from centralized SEO utility
const baseMetadata = constructMetadata({
  title: `${SITE_CONFIG.name} | Watch Exclusive HD & 4K Videos`,
  description:
    SITE_CONFIG.description ||
    `Discover a massive collection of high-definition streaming videos on ${SITE_CONFIG.name}. Enjoy smooth playback, exclusive categories, and an immersive premium viewing experience.`,
  path: "/",
  image: "/brand-cover.jpg",
  keywords: [
    SITE_CONFIG.name,
    `${SITE_CONFIG.name} official`,
    `${SITE_CONFIG.name} streaming`,
    "free adult streaming",
    "watch free videos",
    "free HD streaming",
    "no subscription streaming",
    "HD adult videos",
    "4K adult videos",
    "exclusive media",
    "online entertainment",
  ],
});

// 2. Global root metadata with title template, icons, authors, and adult rating signals
export const metadata: Metadata = {
  ...baseMetadata,
  title: {
    default: `Watch Exclusive HD & 4K Videos | ${SITE_CONFIG.name}`,
    template: `%s | ${SITE_CONFIG.name}`,
  },
  icons: {
    icon: "/favicon.ico",
    apple: "/logo.png",
  },
  authors: [{ name: "9x Developer", url: baseUrl }],
  creator: "9x Developer",
  publisher: SITE_CONFIG.name,
  formatDetection: {
    telephone: false,
    email: false,
    address: false,
  },
  other: {
    rating: "adult",
  },
};

/**
 * Global Root Layout (Server Component)
 * Injects site-wide WebSite + Organization JSON-LD, analytics trackers,
 * theme context, age verification gate, navbar, and footer.
 */
export default function RootLayout({ children }: LayoutProps<"/">) {
  // Global WebSite + Organization JSON-LD graph for sitelinks search box and brand identity
  const rootJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        name: SITE_CONFIG.name,
        url: baseUrl,
        potentialAction: {
          "@type": "SearchAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: `${baseUrl}/search?q={search_term_string}`,
          },
          "query-input": "required name=search_term_string",
        },
      },
      {
        "@type": "Organization",
        name: SITE_CONFIG.name,
        url: baseUrl,
        logo: {
          "@type": "ImageObject",
          url: `${baseUrl}/logo.png`,
          width: 512,
          height: 512,
        },
      },
    ],
  };

  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${inter.className} ${inter.variable} min-h-screen flex flex-col antialiased`}
      >
        {/* Instant Age-Gate Pre-Hydration Script (Prevents Home Page Flash for Humans, Safe for Bots) */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var exempt = ['/terms', '/privacy', '/dmca', '/2257', '/disclaimer', '/contact'];
                  if (exempt.indexOf(window.location.pathname) !== -1) return;
                  var isBot = navigator.webdriver === true || /bot|googlebot|bingbot|yandex|baiduspider|duckduckbot|slurp|facebot|ia_archiver|google-inspectiontool|adsbot|mediapartners/i.test(navigator.userAgent);
                  if (!isBot && localStorage.getItem('age_verified_18_plus') !== 'true') {
                    document.documentElement.classList.add('age-gate-pending');
                  }
                } catch (e) {
                  document.documentElement.classList.add('age-gate-pending');
                }
              })();
            `,
          }}
        />

        <NextTopLoader
          color="#e41b68"
          initialPosition={0.08}
          crawlSpeed={200}
          height={3}
          crawl={true}
          showSpinner={false}
          easing="ease"
          speed={200}
        />
        <VisitorTracker />
        <InteractionHydrator />

        {/* Global WebSite & Organization Structured Data */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(rootJsonLd).replace(/</g, "\\u003c"),
          }}
        />

        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          {/* 18+ Age Verification Gate */}
          <AgeVerificationModal />

          {/* Top Fixed Navigation Bar */}
          <Navbar />

          {/* Global Main Content Wrapper */}
          <main className="container mx-auto w-full flex-1 px-3 pt-16 pb-6 sm:px-4 lg:px-6">
            {children}
          </main>

          {/* Global Footer */}
          <Footer />
        </ThemeProvider>
      </body>
    </html>
  );
}
