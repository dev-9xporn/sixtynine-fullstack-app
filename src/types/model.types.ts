import { GridPaginatedVideosResponse } from "./video.types";

export interface IModelCard {
  id?: string;
  name: string;
  slug: string;
  avatar: string;
  videoCount: number;
  isTrending?: boolean;
  isFeatured?: boolean;
}

export interface GridPaginatedModelsResponse {
  models: IModelCard[];
  currentPage: number;
  totalPages: number;
  totalVideos: number;
  limit: number;
}

  export interface IModelProfile {
    id: string;
    slug?: string;
    name: string;
    knownFor?: string;
    bio?: string | null;
    dateOfBirth?: string | Date | null;
    origin: string;
    totalVideos?: number;
    media?: {
      avatar?: { url?: string | null };
      coverImage?: { url?: string | null };
    };
    videos: GridPaginatedVideosResponse;
  }

export interface ModelProfileHeaderProps {
  model: Omit<IModelProfile, "id" | "slug" | "videos">;
}
