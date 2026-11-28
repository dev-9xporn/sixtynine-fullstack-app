import { Types } from "mongoose";
import { z } from "zod";

const zObjectId = z.custom<Types.ObjectId>(
  (val) => {
    if (typeof val === "string") return Types.ObjectId.isValid(val);
    return val instanceof Types.ObjectId;
  },
  { message: "Invalid MongoDB ObjectId format" }
);

const zId = z.union([zObjectId, z.string()]);

export const AssetFileSchemaZod = z.object({
  url: z.string().trim().nullable().default(null),
  key: z.string().trim().nullable().default(null),
});

export type IAssetFile = z.infer<typeof AssetFileSchemaZod>;

export const PlaylistSeoSchemaZod = z.object({
  metaTitle: z.string().trim().nullable().default(null),
  metaDescription: z.string().trim().nullable().default(null),
  keywords: z.array(z.string().trim()).default([]),
});

export const PlaylistSchemaZod = z.object({
  _id: zId.optional(),
  id: z.string().optional(),

  name: z.string().min(1, "Playlist name is required").trim(),
  slug: z.string().trim().toLowerCase(),
  description: z.string().trim().nullable().default(null),
  isActive: z.boolean().default(true), // 👈 নতুন যুক্ত করা হলো
  isPublic: z.boolean().default(true),
  isDeleted: z.boolean().default(false),
  deletedAt: z.coerce.date().nullable().default(null),
  deletedBy: zObjectId.nullable().default(null),
  status: z.enum(["active", "defunct", "hidden"]).default("active"),
  isVerified: z.boolean().default(true),

  media: z
    .object({
      logo: AssetFileSchemaZod.nullable().default(null),
      coverImage: AssetFileSchemaZod.nullable().default(null),
    })
    .default({ logo: null, coverImage: null }),

  isFeatured: z.boolean().default(false),
  isTrending: z.boolean().default(false),
  priority: z.number().default(0),

  createdBy: zObjectId.optional(),
  updatedBy: zObjectId.nullable().default(null),

  metadata: z
    .object({
      popularity: z.number().default(0),
      averageRating: z.number().default(0),
    })
    .default({ popularity: 0, averageRating: 0 }),

  // 🎯 নতুন যুক্ত হওয়া SEO ফিল্ড
  seo: PlaylistSeoSchemaZod.default({
    metaTitle: null,
    metaDescription: null,
    keywords: [],
  }),

  createdAt: z.coerce.date().optional(),
  updatedAt: z.coerce.date().optional(),
});

export type IPlaylist = z.infer<typeof PlaylistSchemaZod>;