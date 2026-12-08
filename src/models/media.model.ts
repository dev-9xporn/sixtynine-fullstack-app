import type { Model } from "mongoose";
import { model, models, Schema } from "mongoose";
import type { IMedia } from "@/schemas/media.schema";

const AssetFileSchema = new Schema(
  {
    url: { type: String, trim: true, default: null },
    key: { type: String, trim: true, default: null },
  },
  { _id: false },
);

const ReferenceSubSchema = new Schema(
  {
    id: { type: Schema.Types.ObjectId, required: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, trim: true, lowercase: true },
  },
  { _id: false },
);

const mediaSchema = new Schema<IMedia>(
  {
    title: { type: String, required: [true, "Title is required"], trim: true },
    slug: {
      type: String,
      unique: true,
      sparse: true,
      lowercase: true,
      trim: true,
    },
    description: { type: String, trim: true, default: "" },
    badgeText: { type: String, trim: true, default: null },

    category: { type: [ReferenceSubSchema], default: [] },
    tags: { type: [ReferenceSubSchema], default: [] },

    releaseDate: { type: Date, default: null },
    persons: [{ type: Schema.Types.ObjectId, ref: "Person" }],
    playlists: [{ type: Schema.Types.ObjectId, ref: "Playlist" }],

    thumbnails: {
      autoGenerate: { type: Boolean, default: true },
      selected: { type: AssetFileSchema, default: null },
      grid: { type: AssetFileSchema, default: null },
      options: { type: [AssetFileSchema], default: [] },
      generatedAt: { type: Date, default: null },
      _id: false,
    },

    previewVideo: {
      autoGenerate: { type: Boolean, default: true },
      selected: { type: AssetFileSchema, default: null },
      options: { type: [AssetFileSchema], default: [] },
      generatedAt: { type: Date, default: null },
      _id: false,
    },

    duration: { type: Number, default: 0, min: 0 },
    activeResolutions: { type: [String], default: [] },

    videoAssetId: {
      type: Schema.Types.ObjectId,
      ref: "VideoAsset",
      default: null,
    },

    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Creator user ID is required"],
      select: false,
    },
    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    status: {
      type: String,
      enum: [
        "draft",
        "uploading",
        "preprocessing",
        "duplicateConflict",
        "pending",
        "processing",
        "underReview",
        "published",
        "scheduled",
        "unlisted",
        "dmcaRemoved",
        "expired",
        "failed",
      ],
      default: "draft",
    },

    isDraft: { type: Boolean, default: true },
    scheduledDate: { type: Date, default: null },
    isApproved: { type: Boolean, default: false },
    isFeatured: { type: Boolean, default: false },
    isPremium: { type: Boolean, default: false },

    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
    deletedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },

    seo: {
      metaTitle: { type: String, trim: true, default: null },
      metaDescription: { type: String, trim: true, default: null },
      canonicalUrl: { type: String, trim: true, default: null },
      focusKeyword: { type: String, trim: true, default: null },
      isNoIndex: { type: Boolean, default: false },
      _id: false,
    },

    views: {
      real: { type: Number, default: 0, min: 0 },
      initial: { type: Number, default: 0, min: 0 },
      _id: false,
    },
    likes: {
      real: { type: Number, default: 0, min: 0 },
      initial: { type: Number, default: 0, min: 0 },
      _id: false,
    },

    deduplicationMeta: {
      matchedMedia: [
        {
          mediaId: {
            type: Schema.Types.ObjectId,
            ref: "Media",
            required: true,
          },
          matchScore: { type: Number, default: 0 },
          matchReason: { type: String, trim: true },
          _id: false,
        },
      ],
      reviewedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
      reviewedAt: { type: Date, default: null },
      resolutionNote: { type: String, trim: true, default: null },
      highestMatchScore: { type: Number, default: 0 },
      primaryMatchReason: { type: String, trim: true, default: null },
      flaggedAt: { type: Date, default: null },
      reviewStatus: {
        type: String,
        enum: ["unreviewed", "approved", "rejected", "ignored"],
        default: "unreviewed",
      },
      _id: false,
    },

    copyrightMeta: {
      isDmcaRemoved: { type: Boolean, default: false },
      claimantName: { type: String, trim: true, default: null },
      claimReferenceId: { type: String, trim: true, default: null },
      reason: { type: String, trim: true, default: null },
      removedAt: { type: Date, default: null },
      removedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
      assetsPurgedFromStorage: { type: Boolean, default: false },
      _id: false,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);

mediaSchema.index({ status: 1, isDeleted: 1, updatedAt: -1, createdAt: -1 });
mediaSchema.index({ status: 1, isDeleted: 1, views: -1, updatedAt: -1 });
mediaSchema.index({ status: 1, isDeleted: 1, likesCount: -1, updatedAt: -1 });
mediaSchema.index({
  status: 1,
  isDeleted: 1,
  durationSeconds: -1,
  updatedAt: -1,
});
mediaSchema.index({ status: 1, isDeleted: 1, "category.id": 1, updatedAt: -1 });
mediaSchema.index({ status: 1, isDeleted: 1, "actors.id": 1, updatedAt: -1 });
mediaSchema.index({ status: 1, isDeleted: 1, "studio.id": 1, updatedAt: -1 });

export const Media: Model<IMedia> =
  models.Media || model<IMedia>("Media", mediaSchema, "media");
