const DEFAULT_PAGE_LIMIT = 20;

export const PAGINATION_CONFIG = {
  // 🎯 Home Page Limits
  HOME_VIDEOS_LIMIT: DEFAULT_PAGE_LIMIT,
  HOME_CATEGORY_LIMIT: 50,

  // 🎯 Latest video Limits  Latest Video page
  LATEST_VIDEOS_LIMIT: DEFAULT_PAGE_LIMIT,

  // 🎯 Universal video Limits video page
  GRID_VIDEOS_LIMIT: DEFAULT_PAGE_LIMIT,

  // 🎯 Models Limits for models page
  MODELS_GRID_LIMIT: 18,
  MODELS_GRID_VIDEO_LIMIT: 16,

  // 🎯 Studio Limits for Studio page
  STUDIOS_GRID_LIMIT: 24,
  STUDIOS_GRID_VIDEO_LIMIT: 16,

  // 🎯 Category Limits for category page
  POPULAR_CATEGORIES_LIMIT: 12,
  CATEGORIES_GRID_LIMIT: 62,

  // 🎯 Category videos Limits for category video page
  CATEGORY_VIDEOS_LIMIT: DEFAULT_PAGE_LIMIT,

  // 🎯 Watch Page Recommendation Limits
  WATCH_SIDEBAR_LIMIT: 6,
  WATCH_BOTTOM_GRID_LIMIT: 8,
};
