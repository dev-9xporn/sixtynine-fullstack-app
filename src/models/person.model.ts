import type { Model } from "mongoose";
import { model, models, Schema } from "mongoose";
import type { IPerson } from "@/schemas/person.schema";

const AssetFileSchema = new Schema(
  {
    url: { type: String, trim: true, default: null },
    key: { type: String, trim: true, default: null },
  },
  { _id: false }
);

const personSchema = new Schema<IPerson>(
  {
    name: {
      type: String,
      required: [true, "Person name is required"],
      trim: true,
    },
    slug: {
      type: String,
      unique: true,
      sparse: true,
      lowercase: true,
      trim: true,
    },
    bio: { type: String, trim: true, default: null },
    gender: {
      type: String,
      enum: ["male", "female", "other", "non-binary", "unknown"],
      required: true,
    },
    status: {
      type: String,
      enum: ["active", "defunct", "hidden"],
      default: "active",
    },
    dateOfBirth: { type: Date, default: null },
    nationality: [{ type: String, trim: true }],
    countryOfBirth: { type: String, trim: true, default: null },
    placeOfBirth: { type: String, trim: true, default: null },
    media: {
      avatar: { type: AssetFileSchema, default: null },
      coverImage: { type: AssetFileSchema, default: null },
    },
    isVerified: { type: Boolean, default: true },
    isFeatured: { type: Boolean, default: false },
    isTrending: { type: Boolean, default: false },
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
    deletedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    priority: { type: Number, default: 0 },
    knownFor: {
      type: String,
      enum: [
        "actor",
        "director",
        "producer",
        "writer",
        "cinematographer",
        "other",
      ],
      default: "actor",
    },
    metadata: {
      popularity: { type: Number, default: 0, min: 0 },
      _id: false,
    },
    aliases: [{ type: String, trim: true }],
    socialLinks: [{ type: String, trim: true }],
    seo: {
      metaTitle: { type: String, trim: true, default: null },
      metaDescription: { type: String, trim: true, default: null },
      keywords: [{ type: String, trim: true }],
      isNoIndex: { type: Boolean, default: false },
      _id: false,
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
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

personSchema.virtual("videos", {
  ref: "Media",
  localField: "_id",
  foreignField: "persons",
});

personSchema.virtual("totalVideos", {
  ref: "Media",
  localField: "_id",
  foreignField: "persons",
  count: true,
});

export const Person: Model<IPerson> =
  models.Person || model<IPerson>("Person", personSchema, "people");