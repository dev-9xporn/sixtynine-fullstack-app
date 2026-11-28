import {
  INQUIRY_CATEGORIES,
  INQUIRY_STATUSES,
  InquiryCategory,
  InquiryStatus,
} from "@/schemas/inquiry.schema";
import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface IInquiry extends Document {
  fullName: string;
  email: string;
  category: InquiryCategory;
  message: string;
  status: InquiryStatus;
  ipAddress?: string;
  userAgent?: string;
  adminNote?: string;
  resolvedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const InquirySchema = new Schema<IInquiry>(
  {
    fullName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 150,
      index: true,
    },
    category: {
      type: String,
      enum: INQUIRY_CATEGORIES,
      default: "general",
      required: true,
      index: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 5000,
    },
    status: {
      type: String,
      enum: INQUIRY_STATUSES,
      default: "unread",
      required: true,
      index: true,
    },
    ipAddress: {
      type: String,
      trim: true,
    },
    userAgent: {
      type: String,
      trim: true,
    },
    adminNote: {
      type: String,
      trim: true,
      maxlength: 2000,
    },
    resolvedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
    collection: "inquiries",
  },
);

// অ্যাডমিন প্যানেলে দ্রুত ফিল্টার ও লেটেস্ট মেসেজ আগে দেখানোর জন্য কম্পাউন্ড ইনডেক্স
InquirySchema.index({ status: 1, category: 1, createdAt: -1 });

export const Inquiry: Model<IInquiry> =
  mongoose.models.Inquiry || mongoose.model<IInquiry>("Inquiry", InquirySchema);
