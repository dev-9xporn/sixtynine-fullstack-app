import type { Metadata } from "next";
import { StudioGridContent } from "@/components/studios/StudioGridContent";
import { PageWrapper } from "@/components/common/PageWrapper";
import { PAGINATION_CONFIG } from "@/constants/paginationConfig";
import { SITE_CONFIG } from "@/constants/siteConfig";
import { getGridStudios } from "@/services/studio.service";
import { constructMetadata } from "@/utils/seo";

/** Enable Incremental Static Regeneration (ISR) with a 60-second revalidation window. */
export const revalidate = 60;

const itemsPerPage = PAGINATION_CONFIG.STUDIOS_GRID_LIMIT;

/**
 * Generates canonical SEO metadata and keywords for the main studios directory.
 */
export async function generateMetadata(): Promise<Metadata> {
  return constructMetadata({
    title: "Top Adult Studios & Exclusive Production Channels",
    description: `Browse official adult studios, networks, and exclusive production channels on ${SITE_CONFIG.name}. Stream full-length HD & 4K scenes from verified brands.`,
    path: "/studios",
    keywords: [
      `${SITE_CONFIG.name} studios`,
      "Top adult studios",
      "Official adult networks",
      "Exclusive production channels",
      "4K adult studio scenes",
      "HD adult channels directory",
    ],
  });
}

/**
 * Main Studios Directory Page (Page 1, All Letters)
 * Injects CollectionPage JSON-LD structured data and streams initial studio cards.
 */
export default async function StudiosPage() {
  const studiosPromise = getGridStudios({
    limit: itemsPerPage,
    page: 1,
    letter: "ALL",
  });

  // Schema.org CollectionPage structured data for the studio directory
  const collectionJsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: `Adult Studios & Production Channels | ${SITE_CONFIG.name}`,
    url: `${SITE_CONFIG.url.replace(/\/+$/, "")}/studios`,
    description: `Directory of official adult studios and exclusive production channels on ${SITE_CONFIG.name}.`,
    isFamilyFriendly: false,
  };

  return (
    <PageWrapper>
      {/* Escape `<` to prevent premature script tag termination */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(collectionJsonLd).replace(/</g, "\\u003c"),
        }}
      />

      <StudioGridContent
        studiosPromise={studiosPromise}
        selectedLetter="ALL"
        currentPage={1}
      />
    </PageWrapper>
  );
}
