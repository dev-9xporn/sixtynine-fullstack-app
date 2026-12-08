import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { StudioGridContent } from "@/components/studios/StudioGridContent";
import { PageWrapper } from "@/components/common/PageWrapper";
import { PAGINATION_CONFIG } from "@/constants/paginationConfig";
import { SITE_CONFIG } from "@/constants/siteConfig";
import { getGridStudios } from "@/services/studio.service";
import { constructMetadata } from "@/utils/seo";

/** Enable Incremental Static Regeneration (ISR) with a 60-second revalidation window. */
export const revalidate = 60;

interface StudiosBrowsePageProps {
  params: Promise<{ letter: string; page: string }>;
}

const itemsPerPage = PAGINATION_CONFIG.STUDIOS_GRID_LIMIT;
const VALID_LETTERS = new Set([
  "ALL",
  "#",
  ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ".split(""),
]);

/**
 * Normalizes and validates the letter route segment (maps "HASH" to "#").
 */
function parseLetterParam(rawLetter: string): string | null {
  const decoded = decodeURIComponent(rawLetter || "")
    .trim()
    .toUpperCase();
  const normalized = decoded === "HASH" ? "#" : decoded;
  return VALID_LETTERS.has(normalized) ? normalized : null;
}

/**
 * Pre-renders high-traffic studio filter/pagination routes at build time.
 */
export function generateStaticParams() {
  return [
    { letter: "all", page: "2" },
    { letter: "a", page: "1" },
    { letter: "b", page: "1" },
    { letter: "m", page: "1" },
    { letter: "s", page: "1" },
  ];
}

/**
 * Generates no-indexed SEO metadata for filtered or paginated studio browse pages
 * to prevent duplicate indexation of filter combinations.
 */
export async function generateMetadata({
  params,
}: StudiosBrowsePageProps): Promise<Metadata> {
  const { letter, page } = await params;
  const parsedLetter = parseLetterParam(letter);
  const currentPage = Math.max(1, Math.floor(Number(page) || 1));

  if (!parsedLetter) {
    return constructMetadata({
      title: "Page Not Found",
      description: `The requested studio directory page could not be found on ${SITE_CONFIG.name}.`,
      path: "/studios",
      noIndex: true,
    });
  }

  const label =
    parsedLetter === "ALL"
      ? "All Studios"
      : `Studios Starting With "${parsedLetter}"`;

  return constructMetadata({
    title: `${label} - Page ${currentPage} | ${SITE_CONFIG.name}`,
    description: `Browse ${label.toLowerCase()} on ${SITE_CONFIG.name} - Page ${currentPage}. Stream full-length HD & 4K scenes.`,
    path: `/studios/browse/${letter.toLowerCase()}/${currentPage}`,
    noIndex: true,
  });
}

/**
 * Filtered & Paginated Studio Directory Page
 * Validates route parameters, redirects default page 1 to canonical `/studios`,
 * and streams paginated studio results into `StudioGridContent`.
 */
export default async function StudiosBrowsePage({
  params,
}: StudiosBrowsePageProps) {
  const { letter, page } = await params;
  const parsedLetter = parseLetterParam(letter);
  const currentPage = Math.floor(Number(page));

  if (!parsedLetter || !Number.isFinite(currentPage) || currentPage < 1) {
    notFound();
  }

  // Redirect `/studios/browse/all/1` to the canonical `/studios` directory route
  if (parsedLetter === "ALL" && currentPage === 1) {
    redirect("/studios");
  }

  // Pass the promise down so Suspense can stream the directory grid
  const studiosPromise = getGridStudios({
    limit: itemsPerPage,
    page: currentPage,
    letter: parsedLetter,
  });

  return (
    <PageWrapper>
      <StudioGridContent
        studiosPromise={studiosPromise}
        selectedLetter={parsedLetter}
        currentPage={currentPage}
      />
    </PageWrapper>
  );
}
