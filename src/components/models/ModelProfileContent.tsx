import { notFound } from "next/navigation";
import { ModelProfileHeader } from "@/components/models/ModelProfileHeader";
import { VideoGridSection } from "@/components/video/VideoGridSection";
import { getModelProfileDetails } from "@/services/model.service";

interface ModelProfileContentProps {
  slug: string;
  page: number;
  limit: number;
}

/**
 * Server content component for an individual model profile page.
 * Fetches profile metadata and paginated videos in a single database call.
 * Note: JSON-LD structured data is rendered at the route page level via `ModelProfileSchema`.
 */
export async function ModelProfileContent({
  slug,
  page,
  limit,
}: ModelProfileContentProps) {
  // Single DB fetch: retrieves model profile details and paginated videos together
  const modelData = await getModelProfileDetails({ slug, page, limit });

  if (!modelData) {
    notFound();
  }

  return (
    <>
      {/* 1. Profile Hero Header */}
      <ModelProfileHeader model={modelData} />

      {/* 2. Paginated Videos Grid */}
      {modelData.videos && (
        <VideoGridSection
          gridVideos={modelData.videos}
          headerTitle={`${modelData.name}'s Videos`}
          headerAs="h2"
        />
      )}
    </>
  );
}
