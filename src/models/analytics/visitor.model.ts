import type { Model } from "mongoose";
import { model, models, Schema } from "mongoose";
import type { IVisitor, ActorType, DeviceCategory } from "@/schemas/analytics";

export type { IVisitor, ActorType, DeviceCategory };

const TTL_120_DAYS_MS = 1000 * 60 * 60 * 24 * 120;

const visitorSchema = new Schema<IVisitor>(
  {
    visitorKey: {
      type: String,
      required: true,
      unique: true, // Automatically creates unique index
    },

    actorType: {
      type: String,
      enum: ["human", "ai_agent", "crawler", "automation", "unknown"],
      default: "human",
    },
    isBot: {
      type: Boolean,
      default: false,
    },
    botName: {
      type: String,
      trim: true,
      default: null,
    },

    client: {
      userAgent: { type: String, default: "", maxlength: 512 },
      deviceType: {
        type: String,
        enum: ["mobile", "tablet", "desktop", "smart_tv", "bot", "unknown"],
        default: "unknown",
      },
      os: { type: String, trim: true, default: "Unknown" },
      browser: { type: String, trim: true, default: "Unknown" },
      language: { type: String, trim: true, default: null },
      _id: false,
    },

    network: {
      ipHash: { type: String, default: null, select: false },
      country: { type: String, uppercase: true, trim: true, default: null },
      city: { type: String, trim: true, default: null },
      referrerDomain: {
        type: String,
        lowercase: true,
        trim: true,
        default: null,
      },
      _id: false,
    },

    stats: {
      visitCount: { type: Number, default: 1, min: 1 },
      totalViews: { type: Number, default: 0, min: 0 },
      totalLikes: { type: Number, default: 0, min: 0 },
      totalWatchlist: { type: Number, default: 0, min: 0 },
      _id: false,
    },

    isBlocked: {
      type: Boolean,
      default: false,
    },
    firstSeenAt: {
      type: Date,
      default: Date.now,
    },
    lastSeenAt: {
      type: Date,
      default: Date.now,
    },
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + TTL_120_DAYS_MS),
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

// ⚡ Production Analytics, Anti-Spam & TTL Indexes
visitorSchema.index({ actorType: 1, lastSeenAt: -1 });
visitorSchema.index({ "network.country": 1, lastSeenAt: -1 });
visitorSchema.index({ "network.ipHash": 1, createdAt: -1 }); // Same-IP rate limit / spam guard
visitorSchema.index({ "client.deviceType": 1, lastSeenAt: -1 });
visitorSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 }); // Single MongoDB Auto TTL Cleanup

export const Visitor: Model<IVisitor> =
  models.Visitor || model<IVisitor>("Visitor", visitorSchema, "visitors");
