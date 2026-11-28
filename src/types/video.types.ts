// ==========================================
// SORTING ENUM & UI LABELS
// ==========================================
export enum VideoSortBy {
  LATEST = "latest",
  TRENDING = "trending",
  MOST_VIEWED = "mostViewed",
  MOST_LIKED = "mostLiked",
  LONGEST = "longest",
  SHORTEST = "shortest",
  OLDEST = "oldest",
}

export const VIDEO_SORT_LABELS: Record<VideoSortBy, string> = {
  [VideoSortBy.LATEST]: "Latest",
  [VideoSortBy.TRENDING]: "Trending",
  [VideoSortBy.MOST_VIEWED]: "Most Viewed",
  [VideoSortBy.MOST_LIKED]: "Most Liked",
  [VideoSortBy.LONGEST]: "Longest",
  [VideoSortBy.SHORTEST]: "Shortest",
  [VideoSortBy.OLDEST]: "Oldest",
};

// ==========================================
// COMMON REFERENCES & TAXONOMY
// ==========================================
export interface IReferenceItem {
  id: string;
  name: string;
  slug?: string;
}

// ==========================================
// VIDEO CARD & GRID TYPES (Lightweight)
// ==========================================
export interface IVideoCard {
  id: string;
  title: string;
  slug?: string;
  views?: number;
  likes?: number;
  badgeText?: string | null;
  quality?: string | null;
  duration?: number | null;
  formattedDuration?: string | null;
  thumbnailUrl?: string | null;
  previewVideoUrl?: string | null;
  studios?: IReferenceItem[];
  models?: IReferenceItem[];
}

export interface VideoCardProps extends IVideoCard {
  onWatchlistToggle?: (videoId: string) => void;
  isBookmarked?: boolean;
  priority?: boolean;
  onClick?: () => void;
  href?: string;
}

export interface GridPaginatedVideosResponse {
  videos: IVideoCard[];
  currentPage: number;
  totalPages: number;
  totalVideos: number;
  limit: number;
}

export interface GetGridPaginatedVideosOptions {
  categorySlug?: string;
  personSlug?: string;
  playlistSlug?: string;
  tagSlug?: string;
  searchQuery?: string;
  selectedType?: "media" | "person" | "playlist" | "category";
  selectedSlug?: string;
  sortBy?: VideoSortBy;
  limit?: number;
  page?: number;
  excludeId?: string;
}

// ==========================================
// VIDEO DETAILS & HLS PLAYER TYPES (Full)
// ==========================================
export interface IAudioTrack {
  language: string;
  label: string;
  url: string;
  isDefault: boolean;
}

export interface ISubtitleTrack {
  language: string;
  label: string;
  url: string;
  key?: string;
  isDefault: boolean;
}

export interface IHlsStream {
  masterPlaylistUrl: string;
  duration: number;
  activeResolutions: string[];
  videoCodec?: string | null;
  audioCodec?: string | null;
  audioTracks: IAudioTrack[];
  subtitles: ISubtitleTrack[];
}

export interface IVideoDetails {
  id: string;
  slug: string;
  title: string;
  description: string;
  badgeText?: string | null;

  // Ref & Taxonomy
  category: IReferenceItem[];
  tags: IReferenceItem[];
  studios: IReferenceItem[];
  models: IReferenceItem[];

  // Media Assets
  thumbnailUrl?: string | null;
  videoId: string;
  quality: string[];
  duration: string;

  // Engagement & Status
  views: number;
  likes: number;
  isFeatured: boolean;
  releaseDate?: string | Date | null;

  // SEO
  seo?: {
    metaTitle?: string | null;
    metaDescription?: string | null;
    focusKeyword?: string | null;
    isNoIndex?: boolean;
  };
}
