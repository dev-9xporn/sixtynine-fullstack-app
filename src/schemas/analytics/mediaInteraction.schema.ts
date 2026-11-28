import { z } from "zod";
import { zId, zObjectId } from "./visitor.schema";

// ==========================================
// 1. MAIN MEDIA INTERACTION ZOD SCHEMA
// ==========================================
export const MediaInteractionSchemaZod = z.object({
  _id: zId.optional(),
  id: z.string().optional(),

  visitorId: zObjectId,
  mediaId: zObjectId,

  isLiked: z.boolean().default(false),
  likedAt: z.coerce.date().nullable().default(null),

  isWatchlisted: z.boolean().default(false),
  watchlistedAt: z.coerce.date().nullable().default(null),

  isWatched: z.boolean().default(false),
  watchProgress: z.number().min(0).default(0),
  watchCount: z.number().min(0).default(0),
  lastWatchedAt: z.coerce.date().nullable().default(null),

  createdAt: z.coerce.date().optional(),
  updatedAt: z.coerce.date().optional(),
});

// ==========================================
// 2. API REQUEST VALIDATION SCHEMAS (ZOD)
// ==========================================
export const MediaIdParamSchemaZod = z
  .string()
  .trim()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid Media ObjectId");

export const ToggleLikePayloadSchemaZod = z.object({
  action: z.enum(["like", "unlike"]),
});

export const ToggleWatchlistPayloadSchemaZod = z.object({
  action: z.enum(["add", "remove"]),
});

export const RecordWatchHistoryPayloadSchemaZod = z.object({
  progressSeconds: z
    .number()
    .min(0, "Progress cannot be negative")
    .max(86400, "Invalid video duration")
    .optional()
    .default(0),
  incrementView: z.boolean().optional().default(false),
});

export const VisitorMediaListQuerySchemaZod = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(24),
});

// ==========================================
// 3. TYPESCRIPT TYPE INFERENCE
// ==========================================
export type IMediaInteraction = z.infer<typeof MediaInteractionSchemaZod>;
export type ToggleLikePayload = z.infer<typeof ToggleLikePayloadSchemaZod>;
export type ToggleWatchlistPayload = z.infer<
  typeof ToggleWatchlistPayloadSchemaZod
>;
export type RecordWatchHistoryPayload = z.infer<
  typeof RecordWatchHistoryPayloadSchemaZod
>;
export type VisitorMediaListQuery = z.infer<
  typeof VisitorMediaListQuerySchemaZod
>;