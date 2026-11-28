import type { Model } from "mongoose";
import { model, models, Schema } from "mongoose";
import type { IVideoAsset } from "@/schemas/videoAsset.schema";

// ==========================================
// 1. SUB-SCHEMAS (MONGOOSE)
// ==========================================

const originalFileSchema = new Schema(
  {
    url: { type: String, default: null },
    key: { type: String, default: null },
    size: { type: Number, default: 0 },
    duration: { type: Number, default: 0 },
    mimeType: { type: String, default: null },
    extension: { type: String, default: null },
    resolution: { type: String, default: null },
    bitrate: { type: Number, default: null },
    fps: { type: Number, default: null },
    aspectRatio: { type: String, default: null },
  },
  { _id: false },
);

const audioTrackSchema = new Schema(
  {
    language: { type: String, required: true, trim: true },
    label: { type: String, required: true, trim: true },
    url: { type: String, required: true, trim: true },
    isDefault: { type: Boolean, default: false },
  },
  { _id: false },
);

const subtitleSchema = new Schema(
  {
    language: { type: String, required: true, trim: true },
    label: { type: String, required: true, trim: true },
    url: { type: String, required: true, trim: true },
    key: { type: String, trim: true },
    isDefault: { type: Boolean, default: false },
  },
  { _id: false },
);

// 🎯 Storyboard Sub-Schema (ADDED THIS)
const storyboardFileSchema = new Schema(
  {
    url: { type: String, default: null, trim: true },
    key: { type: String, default: null, trim: true },
  },
  { _id: false },
);

const storyboardSchema = new Schema(
  {
    vttFile: { type: storyboardFileSchema, default: null },
    spriteFile: { type: storyboardFileSchema, default: null },
  },
  { _id: false },
);

const hlsOutputSchema = new Schema(
  {
    folderKey: { type: String, trim: true },
    folderUrl: { type: String, trim: true },
    masterPlaylistKey: { type: String, trim: true },
    masterPlaylistUrl: { type: String, trim: true },
    duration: { type: Number, default: 0 },
    totalSize: { type: Number, default: 0 },
    activeResolutions: [{ type: String }],
    videoCodec: { type: String, trim: true, default: null },
    audioCodec: { type: String, trim: true, default: null },
    isEncrypted: { type: Boolean, default: false },
    encryptionType: {
      type: String,
      enum: ["NONE", "AES-128", "SAMPLE-AES"],
      default: "NONE",
    },
    encryptionKey: { type: String, trim: true, default: null },
    primaryProvider: {
      providerName: { type: String, trim: true, default: "r2" },
      baseUrl: { type: String, trim: true, default: null },
    },
    storyboard: { type: storyboardSchema, default: null }, // 👈 🎯 ADDED TO HLS OUTPUT
    audioTracks: [audioTrackSchema],
    subtitles: [subtitleSchema],
  },
  { _id: false },
);

const backupSummarySchema = new Schema(
  {
    isBackedUp: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ["not_started", "pending", "completed", "failed"],
      default: "not_started",
    },
    rawFileBackup: {
      provider: { type: String, trim: true, default: null },
      key: { type: String, trim: true, default: null },
      url: { type: String, trim: true, default: null },
      size: { type: Number, default: 0 },
      backedUpAt: { type: Date, default: null },
    },
    lastError: { type: String, default: null },
  },
  { _id: false },
);

// ==========================================
// 2. MAIN VIDEO ASSET SCHEMA
// ==========================================

const videoAssetSchema = new Schema<IVideoAsset>(
  {
    originalFileName: { type: String, trim: true },

    status: {
      type: String,
      enum: [
        "draft",
        "uploading",
        "preprocessing",
        "pending",
        "processing",
        "completed",
        "expired",
        "failed",
      ],
      default: "draft",
    },
    isUploadComplete: { type: Boolean, default: false },
    isFormSubmitted: { type: Boolean, default: false },

    r2UploadId: { type: String, trim: true, default: null },
    jobId: { type: String, trim: true, default: null },

    processingProgress: { type: Number, default: 0, min: 0, max: 100 },
    processError: { type: String, default: null },

    isHlsEnabled: { type: Boolean, default: true },

    isServerCrashed: { type: Boolean, default: false },
    retryCount: { type: Number, default: 0 },

    originalFile: { type: originalFileSchema, default: null },
    hlsOutput: { type: hlsOutputSchema, default: null },
    backupSummary: { type: backupSummarySchema, default: null },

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

    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
    deletedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    isExpired: { type: Boolean, default: false },
    expiresAt: { type: Date },
  },
  {
    timestamps: true,
  },
);

// ==========================================
// 3. EXPORT MODEL (Next.js Safe)
// ==========================================

export const VideoAsset: Model<IVideoAsset> =
  models.VideoAsset || model<IVideoAsset>("VideoAsset", videoAssetSchema);