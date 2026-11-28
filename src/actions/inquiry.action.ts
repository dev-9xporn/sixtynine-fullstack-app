"use server";

import { headers } from "next/headers";
import { connectDB } from "@/lib/db";
import { createInquirySchema } from "@/schemas/inquiry.schema";
import { Inquiry } from "@/models/inquiry.model";

export interface SubmitInquiryResult {
  success: boolean;
  message: string;
}

// ইন-মেমোরি রেট লিমিটার (MongoDB হিট করার আগেই স্প্যাম রিকোয়েস্ট আটকাবে)
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000; // ১০ মিনিট
const MAX_REQUESTS_PER_WINDOW = 3; // প্রতি ১০ মিনিটে সর্বোচ্চ ৩টি সাবমিশন
const MAX_TRACKED_IPS = 5000; // মেমোরি লিক রোধে সর্বোচ্চ IP লিমিট

const ipRateLimitMap = new Map<string, { count: number; resetAt: number }>();

function checkInMemoryRateLimit(ip: string): {
  allowed: boolean;
  retryAfterSec?: number;
} {
  const now = Date.now();
  const record = ipRateLimitMap.get(ip);

  if (!record || record.resetAt <= now) {
    // মেমোরি সীমা ছাড়ালে পুরনো এন্ট্রি পরিষ্কার করা
    if (ipRateLimitMap.size >= MAX_TRACKED_IPS) {
      const oldestKey = ipRateLimitMap.keys().next().value;
      if (oldestKey) ipRateLimitMap.delete(oldestKey);
    }
    ipRateLimitMap.set(ip, {
      count: 1,
      resetAt: now + RATE_LIMIT_WINDOW_MS,
    });
    return { allowed: true };
  }

  if (record.count >= MAX_REQUESTS_PER_WINDOW) {
    const retryAfterSec = Math.ceil((record.resetAt - now) / 1000);
    return { allowed: false, retryAfterSec };
  }

  record.count += 1;
  return { allowed: true };
}

export async function submitInquiryAction(rawInput: {
  fullName: string;
  email: string;
  category: string;
  message: string;
}): Promise<SubmitInquiryResult> {
  try {
    // ১. পেলোড সাইজ গার্ড (MongoDB বা Zod-এর আগে বড় পেলোড ব্লক করা)
    if (
      !rawInput ||
      typeof rawInput !== "object" ||
      (rawInput.message && rawInput.message.length > 3000) ||
      (rawInput.fullName && rawInput.fullName.length > 150) ||
      (rawInput.email && rawInput.email.length > 200)
    ) {
      return {
        success: false,
        message: "Input exceeds maximum allowed length.",
      };
    }

    // ২. ইউজারের IP নেওয়া ও MongoDB কানেক্ট করার আগেই Rate Limit চেক
    const headersList = await headers();
    const forwardedFor = headersList.get("x-forwarded-for");
    const cfConnectingIp = headersList.get("cf-connecting-ip"); // Cloudflare আসল IP
    const ipAddress =
      cfConnectingIp?.trim() ||
      forwardedFor?.split(",")[0]?.trim() ||
      headersList.get("x-real-ip")?.trim() ||
      "unknown";

    if (ipAddress !== "unknown") {
      const rateCheck = checkInMemoryRateLimit(ipAddress);
      if (!rateCheck.allowed) {
        const waitMinutes = Math.max(
          1,
          Math.ceil((rateCheck.retryAfterSec ?? 60) / 60),
        );
        return {
          success: false,
          message: `Too many requests. Please try again in ${waitMinutes} minute(s).`,
        };
      }
    }

    // ৩. Zod দিয়ে ভ্যালিডেশন
    const parsed = createInquirySchema.safeParse(rawInput);

    if (!parsed.success) {
      return {
        success: false,
        message: parsed.error.issues[0]?.message || "Invalid form data.",
      };
    }

    // ৪. ডাটাবেজ কানেকশন
    await connectDB();

    // ৫. একই ইমেইল বা IP থেকে সাম্প্রতিক ডুপ্লিকেট সাবমিশন চেক (DB Spam Protection)
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
    const recentDuplicate = await Inquiry.exists({
      $or: [
        { email: parsed.data.email.toLowerCase().trim() },
        ...(ipAddress !== "unknown" ? [{ ipAddress }] : []),
      ],
      createdAt: { $gte: fiveMinutesAgo },
    });

    if (recentDuplicate) {
      return {
        success: false,
        message:
          "You have already submitted an inquiry recently. Please wait a few minutes.",
      };
    }

    const rawUserAgent = headersList.get("user-agent") || undefined;
    const userAgent = rawUserAgent ? rawUserAgent.slice(0, 300) : undefined;

    // ৬. ডাটাবেজে সেভ করা
    await Inquiry.create({
      fullName: parsed.data.fullName.trim(),
      email: parsed.data.email.toLowerCase().trim(),
      category: parsed.data.category,
      message: parsed.data.message.trim(),
      ipAddress: ipAddress !== "unknown" ? ipAddress : undefined,
      userAgent,
    });

    return {
      success: true,
      message: "Inquiry submitted successfully.",
    };
  } catch (error) {
    console.error("Failed to submit inquiry:", error);
    return {
      success: false,
      message: "Something went wrong. Please try again later.",
    };
  }
}
