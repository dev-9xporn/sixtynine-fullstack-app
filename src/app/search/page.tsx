import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { searchGridVideos } from "@/services/video.service";
import { VideoGridSection } from "@/components/video/VideoGridSection";
import { PageWrapper } from "@/components/common/PageWrapper";
import { PageHeader } from "@/components/common/PageHeader";
import { EmptyState } from "@/components/common/EmptyState";

interface SearchPageProps {
  searchParams: Promise<{ q?: string; page?: string }>;
}

/**
 * Generates dynamic SEO metadata for search result pages.
 * Sets `noindex, follow` to prevent search engines from indexing internal search URLs
 * while still allowing crawlers to discover linked video pages.
 */
export async function generateMetadata({
  searchParams,
}: SearchPageProps): Promise<Metadata> {
  const { q } = await searchParams;
  const trimmedQuery = q?.trim();

  return {
    title: trimmedQuery ? `Search results for "${trimmedQuery}"` : "Search Videos",
    robots: {
      index: false,
      follow: true,
    },
  };
}

/**
 * Async Server Component that validates query parameters, fetches paginated
 * search results without polluting shared grid caches, and renders the video grid.
 */
async function SearchContent({ searchParams }: SearchPageProps) {
  const resolvedParams = await searchParams;
  const query = resolvedParams.q?.trim() || "";

  // Normalize and validate pagination parameter
  const rawPage = Number(resolvedParams.page);
  const page =
    Number.isFinite(rawPage) && rawPage > 0 ? Math.floor(rawPage) : 1;

  // Redirect empty search queries back to the homepage
  if (!query) {
    redirect("/");
  }

  // Query dedicated search service directly to avoid polluting shared grid caches
  const gridData = await searchGridVideos({
    query,
    page,
    limit: 12,
  });

  return (
    <div className="space-y-6">
      <PageHeader title={`Results for "${query}"`} />

      {gridData.videos.length === 0 ? (
        <EmptyState
          title={`No results found for "${query}"`}
          description="We couldn't find any videos matching your search. Check for typos or try searching with different keywords."
          showAction={true}
          actionLabel="Explore All Videos"
          actionHref="/"
        />
      ) : (
        <VideoGridSection gridVideos={gridData} />
      )}
    </div>
  );
}

/**
 * Search Results Page (Server Component)
 * Streams search results inside a React Suspense boundary.
 */
export default function SearchPage({ searchParams }: SearchPageProps) {
  return (
    <PageWrapper>
      {/* Stream search results with a lightweight loading fallback */}
      <Suspense
        fallback={
          <div className="py-16 text-center text-sm text-muted-foreground">
            Searching...
          </div>
        }
      >
        <SearchContent searchParams={searchParams} />
      </Suspense>
    </PageWrapper>
  );
}