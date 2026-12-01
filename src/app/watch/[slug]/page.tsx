import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import InteractiveVideoPlayer from "@/components/player/InteractiveVideoPlayer";
import { UpNextSidebar } from "@/components/video/UpNextSidebar";
import { VideoDetailsMetaSection } from "@/components/video/VideoDetailsMetaSection";
import { VideoGridSection } from "@/components/video/VideoGridSection";
import { PageWrapper } from "@/components/common/PageWrapper";
import { VideoSchema } from "@/components/seo/VideoSchema";
import { EntityPageViewTracker } from "@/components/analytics/EntityPageViewTracker";
import {
  VideoMetaSkeleton,
  UpNextSidebarSkeleton,
} from "@/components/skeletons/WatchVideoSkeleton";
import { VideoGridSkeleton } from "@/components/skeletons/VideoGridSkeleton";
import { getVideoDetails } from "@/services/videoDetails.service";
import { getGridVideos, VideoSortBy } from "@/services/video.service";
import type { GridPaginatedVideosResponse } from "@/types/video.types";
import { PAGINATION_CONFIG } from "@/constants/paginationConfig";
import { SITE_CONFIG } from "@/constants/siteConfig";
import { constructMetadata } from "@/utils/seo";

interface PageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ autoplay?: string }>;
}

const WATCH_ROUTE_PREFIX = "/watch";

/**
 * Normalizes a video route slug safely for consistent cache hits.
 */
function normalizeSlug(rawSlug: string): string {
  return decodeURIComponent(rawSlug || "")
    .trim()
    .toLowerCase();
}

/**
 * Builds a clean, non-empty SEO description with a smart fallback
 * when a video document has an empty description field.
 */
function resolveVideoDescription(
  media: NonNullable<Awaited<ReturnType<typeof getVideoDetails>>>,
): string {
  const customMetaDesc = media.seo?.metaDescription?.trim();
  const rawDescription = media.description?.trim();

  if (customMetaDesc) return customMetaDesc;
  if (rawDescription) return rawDescription;

  const modelNames = media.models
    ?.map((m) => m.name)
    .filter(Boolean)
    .join(", ");
  const studioName = media.studios?.[0]?.name;
  const qualityBadge = media.badgeText || "HD";

  return [
    `Watch "${media.title}" in full ${qualityBadge} quality on ${SITE_CONFIG.name}.`,
    modelNames ? `Featuring ${modelNames}.` : "",
    studioName ? `Released by ${studioName}.` : "",
  ]
    .filter(Boolean)
    .join(" ");
}

/**
 * Generates dynamic SEO metadata, canonical URL, OpenGraph tags, and keywords
 * for individual video watch pages.
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const normalizedSlug = normalizeSlug(slug);

  const media = await getVideoDetails(normalizedSlug);

  if (!media) {
    return constructMetadata({
      title: "Video Not Found",
      description: `The requested video could not be found on ${SITE_CONFIG.name}.`,
      path: `${WATCH_ROUTE_PREFIX}/${normalizedSlug}`,
      noIndex: true,
    });
  }

  const resolvedDescription = resolveVideoDescription(media);
  const canonicalPath =
    media.seo?.canonicalUrl?.trim() || `${WATCH_ROUTE_PREFIX}/${media.slug}`;

  // Combine stored SEO keywords with model, studio, category, and tag names
  const combinedKeywords = Array.from(
    new Set(
      [
        ...(media.seo?.keywords || []),
        media.seo?.focusKeyword,
        media.title,
        ...media.models.map((m) => m.name),
        ...media.studios.map((s) => s.name),
        ...media.category.slice(0, 5).map((c) => c.name),
        ...media.tags.slice(0, 5).map((t) => t.name),
      ].filter((kw): kw is string => Boolean(kw && kw.trim())),
    ),
  );

  return constructMetadata({
    title: media.seo?.metaTitle?.trim() || media.title,
    description: resolvedDescription,
    path: canonicalPath,
    image: media.thumbnailUrl,
    type: "video.other",
    keywords: combinedKeywords,
    noIndex: Boolean(media.seo?.isNoIndex),
  });
}

/**
 * Video Watch Page (Server Component)
 * Renders the video player, injects Google VideoObject JSON-LD structured data,
 * tracks media views, and streams metadata and related recommendations via Suspense.
 */
export default async function WatchVideoPage({
  params,
  searchParams,
}: PageProps) {
  const [{ slug }, resolvedSearchParams] = await Promise.all([
    params,
    searchParams,
  ]);
  if (!slug) notFound();

  const shouldAutoStart = resolvedSearchParams?.autoplay === "1";
  const normalizedSlug = normalizeSlug(slug);

  // Fetch main video details (shares unstable_cache entry with generateMetadata)
  const media = await getVideoDetails(normalizedSlug);
  if (!media) notFound();

  const primaryCategorySlug = media.category?.[0]?.slug;
  const primaryCategoryName = media.category?.[0]?.name;

  const primaryPersonSlug = media.models?.[0]?.slug;
  const primaryPersonName = media.models?.[0]?.name;

  // Initiate sidebar and bottom grid queries concurrently without blocking initial render
  const sidebarVideosPromise: Promise<GridPaginatedVideosResponse> =
    getGridVideos({
      excludeId: media.id,
      personSlug: primaryPersonSlug,
      limit: PAGINATION_CONFIG.WATCH_SIDEBAR_LIMIT,
      sortBy: VideoSortBy.LATEST,
    });

  const bottomVideosPromise: Promise<GridPaginatedVideosResponse> =
    getGridVideos({
      excludeId: media.id,
      categorySlug: primaryCategorySlug,
      limit: PAGINATION_CONFIG.WATCH_BOTTOM_GRID_LIMIT,
      sortBy: VideoSortBy.MOST_VIEWED,
    });

  const canonicalPath =
    media.seo?.canonicalUrl?.trim() || `${WATCH_ROUTE_PREFIX}/${media.slug}`;
  const pageUrl = `${SITE_CONFIG.url}${canonicalPath}`;
  const primaryStudio = media.studios?.[0];
  const resolvedDescription = resolveVideoDescription(media);

  return (
    <PageWrapper>
      {/* Record media page view after verifying the video exists */}
      <EntityPageViewTracker targetType="media" targetSlug={media.slug} />

      {/* Inject Google VideoObject JSON-LD structured data */}
      <VideoSchema
        title={media.title}
        description={resolvedDescription}
        thumbnailUrl={media.thumbnailUrl}
        uploadDate={media.releaseDate || media.createdAt}
        durationSeconds={media.durationSeconds}
        pageUrl={pageUrl}
        viewsCount={media.views}
        models={media.models
          .filter((m): m is typeof m & { slug: string } => Boolean(m.slug))
          .map((m) => ({ name: m.name, slug: m.slug }))}
        studio={
          primaryStudio?.slug
            ? { name: primaryStudio.name, slug: primaryStudio.slug }
            : undefined
        }
        tags={[
          ...media.tags.map((t) => t.name),
          ...media.category.map((c) => c.name),
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
        {/* Left Column: Video Player & Metadata */}
        <div className="lg:col-span-2 space-y-4 min-w-0">
          <div className="w-full aspect-video rounded-xl overflow-hidden shadow-2xl bg-white dark:bg-black border border-zinc-200 dark:border-zinc-800">
            <InteractiveVideoPlayer
              videoId={media.videoId}
              mediaId={media.id}
              posterUrl={media.thumbnailUrl || ""}
              autoStart={shouldAutoStart}
              resumeFromHistory={shouldAutoStart}
              className="w-full h-full object-cover"
            />
          </div>

          <Suspense fallback={<VideoMetaSkeleton />}>
            <VideoDetailsMetaSection media={media} />
          </Suspense>
        </div>

        {/* Right Column: Model-First Sidebar Recommendations */}
        <div className="w-full lg:col-span-1 space-y-4 min-w-0 pt-2 lg:pt-0">
          <Suspense fallback={<UpNextSidebarSkeleton count={6} />}>
            <SidebarContent
              sidebarVideosPromise={sidebarVideosPromise}
              currentVideoId={media.id}
              modelName={primaryPersonName}
            />
          </Suspense>
        </div>
      </div>

      {/* Bottom Section: Category-Based Related Video Grid */}
      <div className="pt-6 sm:pt-8 border-t border-border/30 mt-6 sm:mt-8">
        <Suspense
          fallback={
            <VideoGridSkeleton
              showTitle={true}
              titleWidth="w-48"
              showCategoryRow={false}
              count={8}
            />
          }
        >
          <BottomGridContent
            bottomVideosPromise={bottomVideosPromise}
            currentVideoId={media.id}
            categorySlug={primaryCategorySlug}
            categoryName={primaryCategoryName}
          />
        </Suspense>
      </div>
    </PageWrapper>
  );
}

// =========================================================================
// HELPER COMPONENTS
// =========================================================================

/**
 * Streams model-specific sidebar video recommendations with a latest-videos fallback.
 */
async function SidebarContent({
  sidebarVideosPromise,
  currentVideoId,
  modelName,
}: {
  sidebarVideosPromise: Promise<GridPaginatedVideosResponse>;
  currentVideoId: string;
  modelName?: string;
}) {
  const data = await sidebarVideosPromise;
  let videos = data.videos || [];

  if (videos.length < 3) {
    const fallbackData = await getGridVideos({
      excludeId: currentVideoId,
      limit: 6,
      sortBy: VideoSortBy.LATEST,
    });
    videos = fallbackData.videos || [];
  }

  if (videos.length === 0) return null;

  const sidebarTitle =
    modelName && data.videos?.length
      ? `More with ${modelName}`
      : "Recommended Videos";

  return <UpNextSidebar videos={videos} title={sidebarTitle} />;
}

/**
 * Streams category-related video grid recommendations with a most-viewed fallback.
 */
async function BottomGridContent({
  bottomVideosPromise,
  currentVideoId,
  categorySlug,
  categoryName,
}: {
  bottomVideosPromise: Promise<GridPaginatedVideosResponse>;
  currentVideoId: string;
  categorySlug?: string;
  categoryName?: string;
}) {
  const data = await bottomVideosPromise;
  let videos = data.videos || [];

  if (videos.length < 4) {
    const globalPopularData = await getGridVideos({
      excludeId: currentVideoId,
      sortBy: VideoSortBy.MOST_VIEWED,
      limit: 8,
    });
    videos = globalPopularData.videos || [];
  }

  if (videos.length === 0) return null;

  const bottomGridData: GridPaginatedVideosResponse = {
    videos: videos.slice(0, 8),
    currentPage: 1,
    totalPages: 1,
    totalVideos: videos.length,
    limit: 8,
  };

  const dynamicTitle = categoryName
    ? `More in ${categoryName}`
    : "Related Videos";

  const seeAllUrl = categorySlug
    ? `/videos/category/${categorySlug}`
    : "/videos/most-viewed";

  return (
    <VideoGridSection
      headerTitle={dynamicTitle}
      headerAs="h2"
      gridVideos={bottomGridData}
      seeAllUrl={seeAllUrl}
    />
  );
}
