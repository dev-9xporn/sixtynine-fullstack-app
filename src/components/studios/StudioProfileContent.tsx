import { notFound } from "next/navigation";
import { StudioProfileHeader } from "@/components/studios/StudioProfileHeader";
import { VideoGridSection } from "@/components/video/VideoGridSection";
import { getStudioProfileDetails } from "@/services/studio.service";

interface StudioProfileContentProps {
  slug: string;
  page: number;
  limit: number;
}

/**
 * Server content component for an individual studio channel page.
 * Fetches studio metadata and paginated videos in a single database call.
 */
export async function StudioProfileContent({
  slug,
  page,
  limit,
}: StudioProfileContentProps) {
  // Single DB fetch: retrieves studio profile details and paginated videos together
  const studioData = await getStudioProfileDetails({ slug, page, limit });

  if (!studioData) {
    notFound();
  }

  return (
    <>
      {/* 1. Studio Profile Hero Header (3:1 Cover & 1:1 Logo) */}
      <StudioProfileHeader studio={studioData} />

      {/* 2. Paginated Studio Videos Grid */}
      {studioData.videos && (
        <VideoGridSection
          gridVideos={studioData.videos}
          headerTitle={`${studioData.name}'s Videos`}
          headerAs="h2"
        />
      )}
    </>
  );
}
