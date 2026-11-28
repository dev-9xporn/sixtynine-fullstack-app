import type { Model } from "mongoose";
import { model, models, Schema } from "mongoose";
import type { ICategory } from "@/schemas/category.schema";

const AssetFileSchema = new Schema(
  {
    url: { type: String, trim: true, default: null },
    key: { type: String, trim: true, default: null },
  },
  { _id: false }
);

const categorySchema = new Schema<ICategory>(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: { type: String, trim: true, default: null },
    isActive: { type: Boolean, default: true },
    image: { type: AssetFileSchema, default: null },
    videoCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    isFeatured: { type: Boolean, default: false },
    isTrending: { type: Boolean, default: false },
    priority: { type: Number, default: 0 },
    views: { type: Number, default: 0, min: 0 },
    weeklyViews: { type: Number, default: 0, min: 0 },
    seo: {
      metaTitle: { type: String, trim: true, default: null },
      metaDescription: { type: String, trim: true, default: null },
      keywords: [{ type: String, trim: true }],
      _id: false,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

export const Category: Model<ICategory> =
  models.Category || model<ICategory>("Category", categorySchema, "categories");