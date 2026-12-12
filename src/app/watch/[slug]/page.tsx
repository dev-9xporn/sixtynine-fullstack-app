import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import InteractiveVideoPlayer from "@/components/player/InteractiveVideoPlayer";
import { UpNextSidebar } from "@/components/video/UpNextSidebar";
import { VideoDetailsMetaSection } from "@/components/video/VideoDetailsMetaSection";
import { PageWrapper } from "@/components/common/PageWrapper";
import { VideoSchema } from "@/components/seo/VideoSchema";
import { EntityPageViewTracker } from "@/components/analytics/EntityPageViewTracker";
import {
  VideoMetaSkeleton,
  UpNextSidebarSkeleton,
} from "@/components/skeletons/WatchVideoSkeleton";
import { getVideoDetails } from "@/services/videoDetails.service";
import { getGridVideos, VideoSortBy } from "@/services/video.service";
import type { GridPaginatedVideosResponse } from "@/types/video.types";
import { PAGINATION_CONFIG } from "@/constants/paginationConfig";
import { SITE_CONFIG } from "@/constants/siteConfig";
import { constructMetadata } from "@/utils/seo";

/** Enable Incremental Static Regeneration (ISR) with a 300-second revalidation window. */
export const revalidate = 300;

interface PageProps {
  params: Promise<{ slug: string }>;
}

const WATCH_ROUTE_PREFIX = "/watch";

/**
 * Normalizes a video route slug safely for consistent cache keys and lookups.
 */
function normalizeSlug(rawSlug: string): string {
  return decodeURIComponent(rawSlug || "")
    .trim()
    .toLowerCase();
}

/**
 * Resolves a clean SEO description using custom meta description, raw description,
 * or a structured fallback built from video metadata.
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
}: PageProps): Promise<Metadata> {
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

  const fallbackTitle =
    media.title.length < 40
      ? `${media.title} - Watch Free HD & 4K Video`
      : media.title;

  return constructMetadata({
    title: media.seo?.metaTitle?.trim() || fallbackTitle,
    description: resolvedDescription,
    path: canonicalPath,
    image: media.thumbnailUrl,
    type: "video.other",
    keywords: combinedKeywords,
    noIndex: Boolean(media.seo?.isNoIndex),
  });
}

/**
 * Video Watch Page (ISR-enabled Server Component)
 * Renders the video player, metadata section, VideoObject JSON-LD schema,
 * page-view tracker, and a category/studio-prioritized sidebar list.
 */
export default async function WatchVideoPage({ params }: PageProps) {
  const { slug } = await params;
  if (!slug) notFound();

  const normalizedSlug = normalizeSlug(slug);

  const media = await getVideoDetails(normalizedSlug);
  if (!media) notFound();

  const primaryCategory = media.category?.[0];
  const primaryStudio = media.studios?.[0];

  // Prioritize category-matched videos, fall back to studio/brand videos, then general popular videos
  const sidebarVideosPromise: Promise<GridPaginatedVideosResponse> =
    primaryCategory?.slug
      ? getGridVideos({
          excludeId: media.id,
          categorySlug: primaryCategory.slug,
          limit: PAGINATION_CONFIG.WATCH_SIDEBAR_LIMIT,
          sortBy: VideoSortBy.MOST_VIEWED,
        })
      : primaryStudio?.slug
        ? getGridVideos({
            excludeId: media.id,
            playlistSlug: primaryStudio.slug,
            limit: PAGINATION_CONFIG.WATCH_SIDEBAR_LIMIT,
            sortBy: VideoSortBy.LATEST,
          })
        : getGridVideos({
            excludeId: media.id,
            limit: PAGINATION_CONFIG.WATCH_SIDEBAR_LIMIT,
            sortBy: VideoSortBy.MOST_VIEWED,
          });

  const canonicalPath =
    media.seo?.canonicalUrl?.trim() || `${WATCH_ROUTE_PREFIX}/${media.slug}`;
  const pageUrl = `${SITE_CONFIG.url}${canonicalPath}`;
  const resolvedDescription = resolveVideoDescription(media);

  return (
    <PageWrapper>
      {/* Record media watch page view */}
      <EntityPageViewTracker targetType="media" targetSlug={media.slug} />

      {/* Inject VideoObject JSON-LD structured data */}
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
          {/* Reserve 16:9 aspect area upfront so layout does not shift while player mounts */}
          <div className="relative w-full aspect-video min-h-52.5 sm:min-h-90 rounded-xl overflow-hidden shadow-2xl bg-black border border-zinc-200 dark:border-zinc-800">
            <div className="absolute inset-0 w-full h-full">
              <InteractiveVideoPlayer
                videoId={media.videoId}
                mediaId={media.id}
                posterUrl={media.thumbnailUrl || ""}
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <Suspense fallback={<VideoMetaSkeleton />}>
            <VideoDetailsMetaSection media={media} />
          </Suspense>
        </div>

        {/* Right Column: Category / Brand Sidebar Recommendations */}
        <div className="w-full lg:col-span-1 space-y-4 min-w-0 pt-2 lg:pt-0">
          <Suspense fallback={<UpNextSidebarSkeleton count={6} />}>
            <SidebarContent
              sidebarVideosPromise={sidebarVideosPromise}
              currentVideoId={media.id}
              categoryName={primaryCategory?.name}
              studioName={primaryStudio?.name}
              studioSlug={primaryStudio?.slug}
            />
          </Suspense>
        </div>
      </div>
    </PageWrapper>
  );
}

/**
 * Resolves sidebar recommendations with progressive fallbacks:
 * category -> studio/brand -> site-wide most viewed.
 */
async function SidebarContent({
  sidebarVideosPromise,
  currentVideoId,
  categoryName,
  studioName,
  studioSlug,
}: {
  sidebarVideosPromise: Promise<GridPaginatedVideosResponse>;
  currentVideoId: string;
  categoryName?: string;
  studioName?: string;
  studioSlug?: string;
}) {
  const data = await sidebarVideosPromise;
  let videos = data.videos || [];
  let sidebarTitle = categoryName
    ? `More in ${categoryName}`
    : studioName
      ? `More from ${studioName}`
      : "Recommended Videos";

  // Try studio videos if category has fewer than 3 items
  if (videos.length < 3 && categoryName && studioSlug) {
    const studioData = await getGridVideos({
      excludeId: currentVideoId,
      playlistSlug: studioSlug,
      limit: PAGINATION_CONFIG.WATCH_SIDEBAR_LIMIT,
      sortBy: VideoSortBy.LATEST,
    });
    if ((studioData.videos?.length || 0) >= 3) {
      videos = studioData.videos;
      sidebarTitle = `More from ${studioName}`;
    }
  }

  // Fall back to global popular videos if still fewer than 3 items
  if (videos.length < 3) {
    const fallbackData = await getGridVideos({
      excludeId: currentVideoId,
      limit: PAGINATION_CONFIG.WATCH_SIDEBAR_LIMIT,
      sortBy: VideoSortBy.MOST_VIEWED,
    });
    videos = fallbackData.videos || [];
    sidebarTitle = "Recommended Videos";
  }

  if (videos.length === 0) return null;

  return <UpNextSidebar videos={videos} title={sidebarTitle} />;
}
