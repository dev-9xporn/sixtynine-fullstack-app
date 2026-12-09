import type { Metadata } from "next";
import { redirect } from "next/navigation";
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
const VALID_LETTERS = new Set([
  "ALL",
  "#",
  ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ".split(""),
]);

export async function generateMetadata({
  searchParams,
}: StudiosPageProps): Promise<Metadata> {
  const params = await searchParams;
  const letter = (params.letter || "ALL").trim().toUpperCase();
  const page = Math.max(1, Math.floor(Number(params.page) || 1));

  const isDefaultCanonical = letter === "ALL" && page === 1;

  if (!isDefaultCanonical) {
    const label =
      letter !== "ALL" && VALID_LETTERS.has(letter)
        ? `Studios Starting With "${letter}"`
        : "All Studios";

    return constructMetadata({
      title: `${label}${page > 1 ? ` - Page ${page}` : ""} | ${SITE_CONFIG.name}`,
      description: `Browse ${label.toLowerCase()} on ${SITE_CONFIG.name}. Stream full-length HD & 4K scenes.`,
      path: "/studios",
      noIndex: true,
    });
  }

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

export default async function StudiosPage({ searchParams }: StudiosPageProps) {
  const params = await searchParams;
  const rawLetter = (params.letter || "ALL").trim().toUpperCase();
  const currentPage = Math.max(1, Math.floor(Number(params.page) || 1));

  const selectedLetter = VALID_LETTERS.has(rawLetter) ? rawLetter : "ALL";

  if (selectedLetter === "ALL" && currentPage > 1) {
    redirect(`/studios/page/${currentPage}`);
  }

  const data = await getGridStudios({
    limit: itemsPerPage,
    page: currentPage,
    letter: selectedLetter,
  });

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
      {selectedLetter === "ALL" && currentPage === 1 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(collectionJsonLd).replace(/</g, "\\u003c"),
          }}
        />
      )}

      <StudioGridContent initialData={data} selectedLetter={selectedLetter} />
    </PageWrapper>
  );
}
