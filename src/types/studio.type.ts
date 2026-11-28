import { GridPaginatedVideosResponse } from "./video.types";

export interface IStudioCard {
  id?: string;
  name: string;
  slug: string;
  logo: string;
  videoCount: number;
  isTrending?: boolean;
  isFeatured?: boolean;
}

export interface GridPaginatedStudiosResponse {
  studios: IStudioCard[];
  currentPage: number;
  totalPages: number;
  totalVideos: number;
  limit: number;
}

export interface IStudioProfile {
  id: string;
  slug?: string;
  name: string;
  description?: string;
  isPublic?: boolean;
  totalVideos?: number;
  media?: {
    logo?: { url?: string | null };
    coverImage?: { url?: string | null };
  };
  videos: GridPaginatedVideosResponse;
}

export interface StudioProfileHeaderProps {
  studio: Omit<IStudioProfile, "id" | "slug" | "videos">;
}
