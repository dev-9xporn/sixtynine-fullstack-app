import type { AspectRatioType } from "@/components/ui/ImagePlaceholder";

/**
 * Shared base properties across all directory entity cards
 * (Categories, Models, and Studios).
 */
interface BaseCardProps {
  /** Optional unique database identifier */
  id?: string;
  /** Display title of the entity */
  name: string;
  /** URL-safe slug used for routing */
  slug: string;
  /** Total published video count associated with this entity */
  videoCount: number;
  /** Displays a trending badge when true */
  isTrending?: boolean;
  /** Displays a featured badge when true */
  isFeatured?: boolean;
  /** Prioritizes image loading (`priority` on `next/image`) for above-the-fold cards */
  priority?: boolean;
  /** Optional aspect ratio override for the card media frame */
  aspectRatio?: AspectRatioType;
  /** Optional click handler for analytics or navigation side effects */
  onClick?: () => void;
}

/**
 * Props for Category directory cards (typically 16:9 cover thumbnails).
 */
export interface CategoryCardProps extends BaseCardProps {
  type: "category";
  imageUrl?: string | null;
}

/**
 * Props for Model directory cards (uses 2:3 portrait avatar images).
 */
export interface ModelCardProps extends BaseCardProps {
  type: "model";
  avatar?: string | null;
}

/**
 * Props for Studio directory cards (uses 1:1 square brand logos).
 */
export interface StudioCardProps extends BaseCardProps {
  type: "studio";
  logo?: string | null;
}

/**
 * Discriminated union type for the polymorphic `DirectoryCard` component.
 */
export type DirectoryCardProps =
  | CategoryCardProps
  | ModelCardProps
  | StudioCardProps;
