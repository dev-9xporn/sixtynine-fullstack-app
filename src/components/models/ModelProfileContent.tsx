import { notFound } from "next/navigation";
import { ModelProfileHeader } from "@/components/models/ModelProfileHeader";
import { VideoGridSection } from "@/components/video/VideoGridSection";
import {
  getModelProfileDetails,
  type ModelHeaderData,
} from "@/services/model.service";
import type { IModelProfile } from "@/types/model.types";

interface ModelProfileContentProps {
  slug?: string;
  page?: number;
  limit?: number;
  initialData?: (IModelProfile & ModelHeaderData) | null;
}

export async function ModelProfileContent({
  slug,
  page = 1,
  limit = 24,
  initialData,
}: ModelProfileContentProps) {
  const modelData =
    initialData !== undefined
      ? initialData
      : slug
        ? await getModelProfileDetails({ slug, page, limit })
        : null;

  if (!modelData) {
    notFound();
  }

  const modelSlug = modelData.slug || slug || "";

  return (
    <>
      <ModelProfileHeader model={modelData} />

      {modelData.videos && (
        <VideoGridSection
          gridVideos={modelData.videos}
          headerTitle={`${modelData.name}'s Videos`}
          headerAs="h2"
          basePath={`/models/${encodeURIComponent(modelSlug)}`}
        />
      )}
    </>
  );
}
