import { Types } from "mongoose";
import { z } from "zod";

// ==========================================
// 0. HELPER: ZOD MONGOOSE OBJECTID SCHEMA
// ==========================================
const zObjectId = z.custom<Types.ObjectId>(
  (val) => {
    if (typeof val === "string") return Types.ObjectId.isValid(val);
    return val instanceof Types.ObjectId;
  },
  { message: "Invalid MongoDB ObjectId" }
);

const zId = z.union([zObjectId, z.string()]);

// ==========================================
// ১. SUB SCHEMAS (ZOD)
// ==========================================

export const AssetFileSchemaZod = z.object({
  url: z.string().trim().nullable().default(null),
  key: z.string().trim().nullable().default(null),
});

export const ReferenceSubSchemaZod = z.object({
  id: zId,
  name: z.string().min(1, "Name is required").trim(),
  slug: z.string().trim().optional(),
});

export const MatchedMediaSchemaZod = z.object({
  _id: zId.optional(),
  mediaId: zObjectId,
  matchScore: z.number().default(0),
  matchReason: z.string().trim().optional(),
});

// 🎯 নতুন যোগ করা Copyright / DMCA Sub-Schema
export const CopyrightMetaSchemaZod = z.object({
  isDmcaRemoved: z.boolean().default(false),
  claimantName: z.string().trim().nullable().default(null),
  claimReferenceId: z.string().trim().nullable().default(null),
  reason: z.string().trim().nullable().default(null),
  removedAt: z.coerce.date().nullable().default(null),
  removedBy: zObjectId.nullable().default(null),
  assetsPurgedFromStorage: z.boolean().default(false),
});

// ==========================================
// ২. MAIN MEDIA ZOD SCHEMA
// ==========================================

export const MediaSchemaZod = z.object({
  _id: zId.optional(),
  id: z.string().optional(),

  title: z.string().min(1, "Title is required").trim(),
  slug: z.string().trim().toLowerCase().optional(),
  description: z.string().trim().default(""),
  badgeText: z.string().trim().nullable().default(null),

  category: z.array(ReferenceSubSchemaZod).default([]),
  tags: z.array(ReferenceSubSchemaZod).default([]),

  releaseDate: z.coerce.date().nullable().default(null),
  persons: z.array(zObjectId).default([]),
  playlists: z.array(zObjectId).default([]),

  thumbnails: z.object({
    autoGenerate: z.boolean().default(true),
    selected: AssetFileSchemaZod.nullable().default(null),
    grid: AssetFileSchemaZod.nullable().default(null),
    options: z.array(AssetFileSchemaZod).default([]),
    generatedAt: z.coerce.date().nullable().default(null),
  }),

  previewVideo: z.object({
    autoGenerate: z.boolean().default(true),
    selected: AssetFileSchemaZod.nullable().default(null),
    options: z.array(AssetFileSchemaZod).default([]),
    generatedAt: z.coerce.date().nullable().default(null),
  }),

  duration: z.number().min(0).default(0),
  activeResolutions: z.array(z.string()).default([]),
  videoAssetId: zObjectId.nullable().default(null),

  createdBy: zObjectId.optional(), // Mongoose-এ select: false থাকায় কুয়েরিতে নাও আসতে পারে
  updatedBy: zObjectId.nullable().default(null),

  status: z
    .enum([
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
    ])
    .default("draft"),

  isDraft: z.boolean().default(true),
  scheduledDate: z.coerce.date().nullable().default(null),
  isApproved: z.boolean().default(false),
  isFeatured: z.boolean().default(false),
  isPremium: z.boolean().default(false),

  isDeleted: z.boolean().default(false),
  deletedAt: z.coerce.date().nullable().default(null),
  deletedBy: zObjectId.nullable().default(null),

  seo: z.object({
    metaTitle: z.string().trim().nullable().default(null),
    metaDescription: z.string().trim().nullable().default(null),
    canonicalUrl: z.string().trim().nullable().default(null),
    focusKeyword: z.string().trim().nullable().default(null),
    isNoIndex: z.boolean().default(false),
  }),

  views: z.object({
    real: z.number().min(0).default(0),
    initial: z.number().min(0).default(0),
  }),

  likes: z.object({
    real: z.number().min(0).default(0),
    initial: z.number().min(0).default(0),
  }),

  deduplicationMeta: z.object({
    matchedMedia: z.array(MatchedMediaSchemaZod).default([]),
    reviewedBy: zObjectId.nullable().default(null),
    reviewedAt: z.coerce.date().nullable().default(null),
    resolutionNote: z.string().trim().nullable().default(null),
    highestMatchScore: z.number().default(0),
    primaryMatchReason: z.string().trim().nullable().default(null),
    flaggedAt: z.coerce.date().nullable().default(null),
    reviewStatus: z
      .enum(["unreviewed", "approved", "rejected", "ignored"])
      .default("unreviewed"),
  }),

  // 🎯 DMCA / Copyright Metadata
  copyrightMeta: CopyrightMetaSchemaZod.default({
    isDmcaRemoved: false,
    claimantName: null,
    claimReferenceId: null,
    reason: null,
    removedAt: null,
    removedBy: null,
    assetsPurgedFromStorage: false,
  }),

  createdAt: z.coerce.date().optional(),
  updatedAt: z.coerce.date().optional(),
});

// ==========================================
// ৩. TYPESCRIPT TYPE INFERENCE
// ==========================================
export type IMedia = z.infer<typeof MediaSchemaZod>;