/**
 * Centralized Next.js `unstable_cache` and `revalidateTag` keys.
 * Used across server services and on-demand webhook revalidation endpoints
 * to invalidate global listings or individual entity pages cleanly.
 */
export const CACHE_TAGS = {
  // Global directory and listing cache tags
  VIDEOS: "grid-videos",
  VIDEO_DETAILS: "video-details",
  CATEGORIES: "categories",
  STUDIOS: "studios-grid",
  MODELS: "models-grid",

  // Dynamic entity-scoped tag builders (targeted single-record invalidation)
  category: (slug: string) => `category-${slug}`,
  person: (slug: string) => `person-${slug}`,
  playlist: (slug: string) => `playlist-${slug}`,
  studioProfile: (slug: string) => `studio-${slug}`,
  modelProfile: (slug: string) => `model-${slug}`,
  videoWatch: (slug: string) => `video-${slug}`,
} as const;
