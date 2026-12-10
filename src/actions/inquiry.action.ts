"use server";

import { headers } from "next/headers";
import { connectDB } from "@/lib/db";
import { createInquirySchema } from "@/schemas/inquiry.schema";
import { Inquiry } from "@/models/inquiry.model";

export interface SubmitInquiryResult {
  success: boolean;
  message: string;
}

// In-memory rate limiter to block spam bursts before hitting MongoDB
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const MAX_REQUESTS_PER_WINDOW = 3; // Max 3 submissions per 10-minute window
const MAX_TRACKED_IPS = 5000; // Cap tracked IPs to prevent unbounded memory growth

const ipRateLimitMap = new Map<string, { count: number; resetAt: number }>();

function checkInMemoryRateLimit(ip: string): {
  allowed: boolean;
  retryAfterSec?: number;
} {
  const now = Date.now();
  const record = ipRateLimitMap.get(ip);

  if (!record || record.resetAt <= now) {
    // Evict the oldest entry when the map reaches its maximum capacity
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
    // 1. Payload size guard (reject oversized payloads before Zod or DB operations)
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

    // 2. Extract client IP and enforce in-memory rate limit prior to DB connection
    const headersList = await headers();
    const forwardedFor = headersList.get("x-forwarded-for");
    const cfConnectingIp = headersList.get("cf-connecting-ip"); // Real client IP behind Cloudflare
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

    // 3. Validate input schema with Zod
    const parsed = createInquirySchema.safeParse(rawInput);

    if (!parsed.success) {
      return {
        success: false,
        message: parsed.error.issues[0]?.message || "Invalid form data.",
      };
    }

    // 4. Establish database connection
    await connectDB();

    // 5. Check for recent duplicate submissions by email or IP (DB-level spam protection)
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

    // 6. Persist validated inquiry to MongoDB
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
