import { Types } from "mongoose";
import { z } from "zod";

// ==========================================
// 0. HELPER: MONGOOSE OBJECTID ZOD SCHEMA
// ==========================================
const zObjectId = z.custom<Types.ObjectId>(
  (val) => {
    if (typeof val === "string") return Types.ObjectId.isValid(val);
    return val instanceof Types.ObjectId;
  },
  { message: "Invalid MongoDB ObjectId format" },
);

// ==========================================
// ১. SUB-SCHEMAS (ZOD)
// ==========================================

export const OriginalFileSchemaZod = z
  .object({
    url: z.string().trim().nullable().default(null),
    key: z.string().trim().nullable().default(null),
    size: z.number().default(0),
    duration: z.number().default(0),
    mimeType: z.string().trim().nullable().default(null),
    extension: z.string().trim().nullable().default(null),

    // Technical Metadata
    resolution: z.string().trim().nullable().default(null),
    bitrate: z.number().nullable().default(null),
    fps: z.number().nullable().default(null),
    aspectRatio: z.string().trim().nullable().default(null),
  })
  .nullable()
  .default(null);

export const AudioTrackSchemaZod = z.object({
  language: z.string().min(1, "Language is required").trim(),
  label: z.string().min(1, "Label is required").trim(),
  url: z.string().min(1, "URL is required").trim(),
  isDefault: z.boolean().default(false),
});

export const SubtitleSchemaZod = z.object({
  language: z.string().min(1, "Language is required").trim(),
  label: z.string().min(1, "Label is required").trim(),
  url: z.string().min(1, "URL is required").trim(),
  key: z.string().trim().optional(),
  isDefault: z.boolean().default(false),
});

// 🎯 Storyboard File Schema
export const StoryboardFileSchemaZod = z.object({
  url: z.string().trim().nullable().default(null),
  key: z.string().trim().nullable().default(null),
});

// 🎯 Storyboard Main Schema
export const StoryboardSchemaZod = z
  .object({
    vttFile: StoryboardFileSchemaZod.nullable().default(null),
    spriteFile: StoryboardFileSchemaZod.nullable().default(null),
  })
  .nullable()
  .default(null);

export const HlsOutputSchemaZod = z
  .object({
    folderKey: z.string().trim().optional(),
    folderUrl: z.string().trim().optional(),
    masterPlaylistKey: z.string().trim().optional(),
    masterPlaylistUrl: z.string().trim().optional(),

    duration: z.number().default(0),
    totalSize: z.number().default(0),
    activeResolutions: z.array(z.string()).default([]),

    videoCodec: z.string().trim().nullable().default(null),
    audioCodec: z.string().trim().nullable().default(null),

    isEncrypted: z.boolean().default(false),
    encryptionType: z.enum(["NONE", "AES-128", "SAMPLE-AES"]).default("NONE"),
    encryptionKey: z.string().trim().nullable().default(null),

    primaryProvider: z
      .object({
        providerName: z.string().trim().default("r2"),
        baseUrl: z.string().trim().nullable().default(null),
      })
      .default({ providerName: "r2", baseUrl: null }),

    storyboard: StoryboardSchemaZod, // 👈 🎯 ADDED STORYBOARD HERE

    audioTracks: z.array(AudioTrackSchemaZod).default([]),
    subtitles: z.array(SubtitleSchemaZod).default([]),
  })
  .optional();

export const BackupSummarySchemaZod = z
  .object({
    isBackedUp: z.boolean().default(false),
    status: z
      .enum(["not_started", "pending", "completed", "failed"])
      .default("not_started"),
    rawFileBackup: z
      .object({
        provider: z.string().trim().nullable().default(null),
        key: z.string().trim().nullable().default(null),
        url: z.string().trim().nullable().default(null),
        size: z.number().default(0),
        backedUpAt: z.date().nullable().default(null),
      })
      .optional(),
    lastError: z.string().nullable().default(null),
  })
  .optional();

// ==========================================
// ২. MAIN VIDEO ASSET ZOD SCHEMA
// ==========================================
export const VideoAssetSchemaZod = z.object({
  originalFileName: z.string().trim().optional(),

  status: z
    .enum([
      "draft",
      "uploading",
      "preprocessing",
      "pending",
      "processing",
      "completed",
      "expired",
      "failed",
    ])
    .default("draft"),

  isUploadComplete: z.boolean().default(false),
  isFormSubmitted: z.boolean().default(false),

  r2UploadId: z.string().trim().nullable().default(null),
  jobId: z.string().trim().nullable().default(null),

  processingProgress: z.number().min(0).max(100).default(0),
  processError: z.string().nullable().default(null),

  isHlsEnabled: z.boolean().default(true),

  isServerCrashed: z.boolean().default(false),
  retryCount: z.number().default(0),

  originalFile: OriginalFileSchemaZod,
  hlsOutput: HlsOutputSchemaZod,
  backupSummary: BackupSummarySchemaZod,

  createdBy: zObjectId,
  updatedBy: zObjectId.nullable().default(null),

  isDeleted: z.boolean().default(false),
  deletedAt: z.date().nullable().default(null),
  deletedBy: zObjectId.nullable().default(null),
  isExpired: z.boolean().default(false),
  expiresAt: z.date().optional(),
});

// ==========================================
// ৩. TYPESCRIPT TYPE INFERENCE
// ==========================================
export type IVideoAsset = z.infer<typeof VideoAssetSchemaZod>;
export type IAudioTrack = z.infer<typeof AudioTrackSchemaZod>;
export type ISubtitle = z.infer<typeof SubtitleSchemaZod>;
export type IStoryboard = z.infer<typeof StoryboardSchemaZod>;
