import { Types } from "mongoose";
import { z } from "zod";

// ==========================================
// 0. HELPERS
// ==========================================
const zObjectId = z.custom<Types.ObjectId>(
  (val) => {
    if (typeof val === "string") return Types.ObjectId.isValid(val);
    return val instanceof Types.ObjectId;
  },
  { message: "Invalid MongoDB ObjectId format" }
);

const zId = z.union([zObjectId, z.string()]);

// ==========================================
// ১. ASSET FILE & SEO SUB-SCHEMAS
// ==========================================
export const AssetFileSchemaZod = z.object({
  url: z.string().trim().nullable().default(null),
  key: z.string().trim().nullable().default(null),
});

export type IAssetFile = z.infer<typeof AssetFileSchemaZod>;

export const CategorySeoSchemaZod = z.object({
  metaTitle: z.string().trim().nullable().default(null),
  metaDescription: z.string().trim().nullable().default(null),
  keywords: z.array(z.string().trim()).default([]),
});

// ==========================================
// ২. CATEGORY ZOD SCHEMA
// ==========================================
export const CategorySchemaZod = z.object({
  _id: zId.optional(),
  id: z.string().optional(),

  name: z.string().min(1, "Category name is required").trim(),
  slug: z.string().trim().toLowerCase(),
  description: z.string().trim().nullable().default(null),
  isActive: z.boolean().default(true),
  image: AssetFileSchemaZod.nullable().default(null),
  videoCount: z.number().min(0).default(0),

  // 🎯 ১. MANUALLY PINNED / FEATURED FLAGS
  isFeatured: z.boolean().default(false),
  isTrending: z.boolean().default(false),
  priority: z.number().default(0),

  // 🎯 ২. DYNAMIC ANALYTICS
  views: z.number().min(0).default(0),
  weeklyViews: z.number().min(0).default(0),

  // 🎯 ৩. SEO METADATA
  seo: CategorySeoSchemaZod.default({
    metaTitle: null,
    metaDescription: null,
    keywords: [],
  }),

  // Timestamps
  createdAt: z.coerce.date().optional(),
  updatedAt: z.coerce.date().optional(),
});

// ==========================================
// ৩. TYPESCRIPT TYPE INFERENCE
// ==========================================
export type ICategory = z.infer<typeof CategorySchemaZod>;