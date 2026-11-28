import { z } from "zod";

export const INQUIRY_CATEGORIES = [
  "general",
  "dmca",
  "abuse",
  "technical",
  "advertising",
] as const;

export const INQUIRY_CATEGORY_LABELS: Record<
  (typeof INQUIRY_CATEGORIES)[number],
  string
> = {
  general: "General Support / Inquiry",
  dmca: "DMCA Copyright Takedown",
  abuse: "Report Abuse / Illegal Content",
  technical: "Technical Issue / Bug Report",
  advertising: "Advertising / Business Partnership",
};

export const INQUIRY_STATUSES = [
  "unread",
  "in_progress",
  "resolved",
  "spam",
] as const;

export const createInquirySchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters")
    .max(100, "Full name cannot exceed 100 characters"),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Please enter a valid email address")
    .max(150, "Email cannot exceed 150 characters"),
  category: z.enum(INQUIRY_CATEGORIES, {
    message: "Please select a valid inquiry category",
  }),
  message: z
    .string()
    .trim()
    .min(10, "Message must be at least 10 characters")
    .max(5000, "Message cannot exceed 5000 characters"),
});

export type CreateInquiryInput = z.infer<typeof createInquirySchema>;
export type InquiryCategory = (typeof INQUIRY_CATEGORIES)[number];
export type InquiryStatus = (typeof INQUIRY_STATUSES)[number];