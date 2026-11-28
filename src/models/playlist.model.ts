import type { Model } from "mongoose";
import { model, models, Schema } from "mongoose";
import type { IPlaylist } from "@/schemas/playlist.schema";

const AssetFileSchema = new Schema(
  {
    url: { type: String, trim: true, default: null },
    key: { type: String, trim: true, default: null },
  },
  { _id: false }
);

const playlistSchema = new Schema<IPlaylist>(
  {
    name: {
      type: String,
      required: [true, "Playlist name is required"],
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
    isPublic: { type: Boolean, default: true },
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
    deletedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    status: {
      type: String,
      enum: ["active", "defunct", "hidden"],
      default: "active",
    },
    isVerified: { type: Boolean, default: true },
    media: {
      logo: { type: AssetFileSchema, default: null },
      coverImage: { type: AssetFileSchema, default: null },
    },
    isFeatured: { type: Boolean, default: false },
    isTrending: { type: Boolean, default: false },
    priority: { type: Number, default: 0 },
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
    metadata: {
      popularity: { type: Number, default: 0 },
      averageRating: { type: Number, default: 0 },
      _id: false,
    },
    seo: {
      metaTitle: { type: String, trim: true, default: null },
      metaDescription: { type: String, trim: true, default: null },
      keywords: [{ type: String, trim: true }],
      _id: false,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

playlistSchema.virtual("mediaList", {
  ref: "Media",
  localField: "_id",
  foreignField: "playlists",
});
playlistSchema.virtual("videos", {
  ref: "Media",
  localField: "_id",
  foreignField: "playlists",
});
playlistSchema.virtual("totalVideos", {
  ref: "Media",
  localField: "_id",
  foreignField: "playlists",
  count: true,
});

export const Playlist: Model<IPlaylist> =
  models.Playlist || model<IPlaylist>("Playlist", playlistSchema, "playlists");