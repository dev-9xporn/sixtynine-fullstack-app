import type { Model } from "mongoose";
import { model, models, Schema } from "mongoose";
import type { IMediaInteraction } from "@/schemas/analytics";

export type { IMediaInteraction };

const mediaInteractionSchema = new Schema<IMediaInteraction>(
  {
    visitorId: {
      type: Schema.Types.ObjectId,
      ref: "Visitor",
      required: true,
    },
    mediaId: {
      type: Schema.Types.ObjectId,
      ref: "Media",
      required: true,
    },
    isLiked: { type: Boolean, default: false },
    likedAt: { type: Date, default: null },
    isWatchlisted: { type: Boolean, default: false },
    watchlistedAt: { type: Date, default: null },
    isWatched: { type: Boolean, default: false },
    watchProgress: { type: Number, default: 0, min: 0 },
    watchCount: { type: Number, default: 0, min: 0 },
    lastWatchedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

// 🛡️ ১. ১ জন ভিজিটর = ১টি ভিডিওর জন্য ১টি ইউনিক রেকর্ড (Duplicate Like/View Block)
mediaInteractionSchema.index({ visitorId: 1, mediaId: 1 }, { unique: true });

// ⚡ ২. Partial Compound Indexes (শুধু true ডকুমেন্টগুলো ইনডেক্স হবে -> কম RAM + ফাস্ট কুয়েরি)
mediaInteractionSchema.index(
  { visitorId: 1, likedAt: -1 },
  { partialFilterExpression: { isLiked: true } },
);

mediaInteractionSchema.index(
  { visitorId: 1, watchlistedAt: -1 },
  { partialFilterExpression: { isWatchlisted: true } },
);

mediaInteractionSchema.index(
  { visitorId: 1, lastWatchedAt: -1 },
  { partialFilterExpression: { isWatched: true } },
);

// 📊 ৩. Trending & Admin Media Analytics Index (কোন ভিডিওতে সম্প্রতি বেশি লাইক/ভিউ আসছে)
mediaInteractionSchema.index(
  { mediaId: 1, likedAt: -1 },
  { partialFilterExpression: { isLiked: true } },
);

export const MediaInteraction: Model<IMediaInteraction> =
  models.MediaInteraction ||
  model<IMediaInteraction>(
    "MediaInteraction",
    mediaInteractionSchema,
    "media_interactions",
  );