import type { Model } from "mongoose";
import { model, models, Schema } from "mongoose";
import type { IEntityStats } from "@/schemas/analytics";

const entityStatsSchema = new Schema<IEntityStats>(
  {
    targetType: {
      type: String,
      enum: ["category", "tag", "studio", "model", "media"],
      required: true,
    },
    targetSlug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    totalClicks: { type: Number, default: 0, min: 0 },
    totalPageViews: { type: Number, default: 0, min: 0 },
    totalVideoPlays: { type: Number, default: 0, min: 0 },
    deviceBreakdown: {
      mobile: { type: Number, default: 0, min: 0 },
      desktop: { type: Number, default: 0, min: 0 },
      tablet: { type: Number, default: 0, min: 0 },
      smart_tv: { type: Number, default: 0, min: 0 },
      unknown: { type: Number, default: 0, min: 0 },
      _id: false,
    },
    lastInteractedAt: { type: Date, default: Date.now },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

// ⚡ High-Performance Compound Indexes (No duplicate single indexes)
entityStatsSchema.index({ targetType: 1, targetSlug: 1 }, { unique: true });
entityStatsSchema.index({ targetType: 1, totalVideoPlays: -1 });
entityStatsSchema.index({ targetType: 1, totalClicks: -1 });
entityStatsSchema.index({ targetType: 1, totalPageViews: -1 });

export const EntityStats: Model<IEntityStats> =
  models.EntityStats ||
  model<IEntityStats>("EntityStats", entityStatsSchema, "entity_stats");
