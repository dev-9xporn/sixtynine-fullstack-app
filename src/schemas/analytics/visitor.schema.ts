import { Types } from "mongoose";
import { z } from "zod";

// ==========================================
// 0. HELPER: ZOD MONGOOSE OBJECTID SCHEMA
// ==========================================
export const zObjectId = z.custom<Types.ObjectId>(
  (val) => {
    if (typeof val === "string") return Types.ObjectId.isValid(val);
    return val instanceof Types.ObjectId;
  },
  { message: "Invalid MongoDB ObjectId" },
);

export const zId = z.union([zObjectId, z.string()]);

// ==========================================
// 1. ENUMS & SUB SCHEMAS (ZOD)
// ==========================================
export const ActorTypeEnum = z.enum([
  "human",
  "ai_agent",
  "crawler",
  "automation",
  "unknown",
]);

export const DeviceCategoryEnum = z.enum([
  "mobile",
  "tablet",
  "desktop",
  "smart_tv",
  "bot",
  "unknown",
]);

export const VisitorClientSchemaZod = z.object({
  userAgent: z.string().max(512).default(""),
  deviceType: DeviceCategoryEnum.default("unknown"),
  os: z.string().trim().default("Unknown"),
  browser: z.string().trim().default("Unknown"),
  language: z.string().trim().nullable().default(null),
});

export const VisitorNetworkSchemaZod = z.object({
  ipHash: z.string().nullable().default(null).optional(), // select: false থাকায় কুয়েরিতে নাও আসতে পারে
  country: z.string().trim().toUpperCase().nullable().default(null),
  city: z.string().trim().nullable().default(null),
  referrerDomain: z.string().trim().toLowerCase().nullable().default(null),
});

export const VisitorStatsSchemaZod = z.object({
  visitCount: z.number().min(1).default(1),
  totalViews: z.number().min(0).default(0),
  totalLikes: z.number().min(0).default(0),
  totalWatchlist: z.number().min(0).default(0),
});

// ==========================================
// 2. MAIN VISITOR ZOD SCHEMA
// ==========================================
export const VisitorSchemaZod = z.object({
  _id: zId.optional(),
  id: z.string().optional(),

  visitorKey: z.string().min(16, "Visitor key is required").trim(),

  actorType: ActorTypeEnum.default("human"),
  isBot: z.boolean().default(false),
  botName: z.string().trim().nullable().default(null),

  client: VisitorClientSchemaZod.default({
    userAgent: "",
    deviceType: "unknown",
    os: "Unknown",
    browser: "Unknown",
    language: null,
  }),

  network: VisitorNetworkSchemaZod.default({
    country: null,
    city: null,
    referrerDomain: null,
  }),

  stats: VisitorStatsSchemaZod.default({
    visitCount: 1,
    totalViews: 0,
    totalLikes: 0,
    totalWatchlist: 0,
  }),

  isBlocked: z.boolean().default(false),
  firstSeenAt: z.coerce.date().default(() => new Date()),
  lastSeenAt: z.coerce.date().default(() => new Date()),
  expiresAt: z.coerce
    .date()
    .default(() => new Date(Date.now() + 1000 * 60 * 60 * 24 * 120)),

  createdAt: z.coerce.date().optional(),
  updatedAt: z.coerce.date().optional(),
});

// ==========================================
// 3. TYPESCRIPT TYPE INFERENCE
// ==========================================
export type ActorType = z.infer<typeof ActorTypeEnum>;
export type DeviceCategory = z.infer<typeof DeviceCategoryEnum>;
export type IVisitor = z.infer<typeof VisitorSchemaZod>;