import { notFound } from "next/navigation";
import { StudioProfileHeader } from "@/components/studios/StudioProfileHeader";
import { VideoGridSection } from "@/components/video/VideoGridSection";
import {
  getStudioProfileDetails,
  type StudioHeaderData,
} from "@/services/studio.service";
import type { IStudioProfile } from "@/types/studio.type";

interface StudioProfileContentProps {
  slug?: string;
  page?: number;
  limit?: number;
  initialData?: (IStudioProfile & StudioHeaderData) | null;
}

export async function StudioProfileContent({
  slug,
  page = 1,
  limit = 24,
  initialData,
}: StudioProfileContentProps) {
  const studioData =
    initialData !== undefined
      ? initialData
      : slug
        ? await getStudioProfileDetails({ slug, page, limit })
        : null;

  if (!studioData) {
    notFound();
  }

  const studioSlug = studioData.slug || slug || "";

  return (
    <>
      <StudioProfileHeader studio={studioData} />

      {studioData.videos && (
        <VideoGridSection
          gridVideos={studioData.videos}
          headerTitle={`${studioData.name}'s Videos`}
          headerAs="h2"
          basePath={`/studios/${encodeURIComponent(studioSlug)}`}
        />
      )}
    </>
  );
}