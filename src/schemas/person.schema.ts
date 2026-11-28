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

export const PersonSeoSchemaZod = z.object({
  metaTitle: z.string().trim().nullable().default(null),
  metaDescription: z.string().trim().nullable().default(null),
  keywords: z.array(z.string().trim()).default([]),
  isNoIndex: z.boolean().default(false),
});

export const PersonSchemaZod = z.object({
  _id: zId.optional(),
  id: z.string().optional(),

  name: z.string().min(1, "Person name is required").trim(),
  slug: z.string().trim().toLowerCase().optional(),
  bio: z.string().trim().nullable().default(null),
  gender: z.enum(["male", "female", "other", "non-binary", "unknown"]),
  status: z.enum(["active", "defunct", "hidden"]).default("active"),
  dateOfBirth: z.coerce.date().nullable().default(null),
  nationality: z.array(z.string().trim()).default([]),
  countryOfBirth: z.string().trim().nullable().default(null),
  placeOfBirth: z.string().trim().nullable().default(null),

  media: z
    .object({
      avatar: AssetFileSchemaZod.nullable().default(null),
      coverImage: AssetFileSchemaZod.nullable().default(null),
    })
    .default({ avatar: null, coverImage: null }),

  isVerified: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  isTrending: z.boolean().default(false),
  isDeleted: z.boolean().default(false),
  deletedAt: z.coerce.date().nullable().default(null),
  deletedBy: zObjectId.nullable().default(null),

  priority: z.number().default(0),
  knownFor: z
    .enum([
      "actor",
      "director",
      "producer",
      "writer",
      "cinematographer",
      "other",
    ])
    .default("actor"),

  metadata: z
    .object({
      popularity: z.number().min(0).default(0),
    })
    .default({ popularity: 0 }),

  // 🎯 নতুন যুক্ত হওয়া SEO ও Identity ফিল্ডসমূহ
  aliases: z.array(z.string().trim()).default([]),
  socialLinks: z.array(z.string().trim()).default([]),
  seo: PersonSeoSchemaZod.default({
    metaTitle: null,
    metaDescription: null,
    keywords: [],
    isNoIndex: false,
  }),

  createdBy: zObjectId.optional(),
  updatedBy: zObjectId.nullable().default(null),

  createdAt: z.coerce.date().optional(),
  updatedAt: z.coerce.date().optional(),
});

export type IPerson = z.infer<typeof PersonSchemaZod>;