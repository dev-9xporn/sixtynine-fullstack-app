import type { Document } from "mongoose";

export type EntityTargetType = "category" | "tag" | "studio" | "model" | "media";

export interface IEntityStats extends Document {
  targetType: EntityTargetType;
  targetSlug: string;
  totalClicks: number;
  totalPageViews: number;
  totalVideoPlays: number;
  deviceBreakdown: {
    mobile: number;
    desktop: number;
    tablet: number;
    smart_tv: number;
    unknown: number;
  };
  lastInteractedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}