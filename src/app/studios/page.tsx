import type { Metadata } from "next";
import { StudioGridContent } from "@/components/studios/StudioGridContent";
import { PageWrapper } from "@/components/common/PageWrapper";
import { PAGINATION_CONFIG } from "@/constants/paginationConfig";
import { SITE_CONFIG } from "@/constants/siteConfig";
import { getGridStudios } from "@/services/studio.service";
import { constructMetadata } from "@/utils/seo";

interface StudiosPageProps {
  searchParams: Promise<{
    letter?: string;
    page?: string;
  }>;
}

const itemsPerPage = PAGINATION_CONFIG.STUDIOS_GRID_LIMIT;
const BASE_PATH = "/studios";

/**
 * Normalizes and validates the alphabetical filter parameter (`ALL`, `#`, or `A-Z`).
 */
function normalizeLetterParam(rawLetter?: string): string {
  const cleaned = (rawLetter || "ALL").trim().toUpperCase();
  return cleaned === "ALL" || cleaned === "#" || /^[A-Z0-9]$/.test(cleaned)
    ? cleaned
    : "ALL";
}

/**
 * Builds canonical relative path preserving non-default filter and pagination params.
 */
function buildStudiosPath(letter: string, page: number): string {
  const params = new URLSearchParams();
  if (letter !== "ALL") params.set("letter", letter);
  if (page > 1) params.set("page", String(page));

  const queryString = params.toString();
  return queryString ? `${BASE_PATH}?${queryString}` : BASE_PATH;
}

/**
 * Generates filter- and pagination-aware SEO metadata for the Studios directory,
 * overriding the static layout canonical URL when `?letter=` or `?page=` is active.
 */
export async function generateMetadata({
  searchParams,
}: StudiosPageProps): Promise<Metadata> {
  const resolvedParams = await searchParams;
  const selectedLetter = normalizeLetterParam(resolvedParams.letter);
  const currentPage = Math.max(1, Math.floor(Number(resolvedParams.page) || 1));

  const letterLabel =
    selectedLetter !== "ALL" ? ` Starting With "${selectedLetter}"` : "";
  const pageLabel = currentPage > 1 ? ` - Page ${currentPage}` : "";

  const title =
    selectedLetter !== "ALL" || currentPage > 1
      ? `Adult Studios & Production Channels${letterLabel}${pageLabel}`
      : "Top Adult Studios & Exclusive Production Channels";

  return constructMetadata({
    title,
    description: `Browse official adult studios${letterLabel.toLowerCase()}, networks, and exclusive production channels on ${SITE_CONFIG.name}. Stream full-length HD & 4K scenes from verified brands.`,
    path: buildStudiosPath(selectedLetter, currentPage),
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
 * Studios Directory Page (Server Component)
 * Initiates non-blocking studio grid fetching, injects CollectionPage JSON-LD schema,
 * and passes the data promise down to the streaming grid component.
 */
export default async function StudiosPage({ searchParams }: StudiosPageProps) {
  const resolvedParams = await searchParams;
  const selectedLetter = normalizeLetterParam(resolvedParams.letter);
  const currentPage = Math.max(1, Math.floor(Number(resolvedParams.page) || 1));

  // Initiate studio directory fetch without blocking initial shell render
  const studiosPromise = getGridStudios({
    limit: itemsPerPage,
    page: currentPage,
    letter: selectedLetter,
  });

  const currentPath = buildStudiosPath(selectedLetter, currentPage);
  const letterLabel = selectedLetter !== "ALL" ? ` (${selectedLetter})` : "";
  const pageLabel = currentPage > 1 ? ` - Page ${currentPage}` : "";

  const collectionJsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: `Adult Studios & Production Channels${letterLabel}${pageLabel} | ${SITE_CONFIG.name}`,
    url: `${SITE_CONFIG.url.replace(/\/+$/, "")}${currentPath}`,
    description: `Directory of official adult studios and exclusive production channels on ${SITE_CONFIG.name}.`,
    isFamilyFriendly: false,
  };

  return (
    <PageWrapper>
      {/* Inject sanitized JSON-LD structured data (escape '<' to prevent script-breakout XSS) */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(collectionJsonLd).replace(/</g, "\\u003c"),
        }}
      />

      <StudioGridContent
        studiosPromise={studiosPromise}
        selectedLetter={selectedLetter}
        currentPage={currentPage}
      />
    </PageWrapper>
  );
}
