import crypto from "crypto";
import { headers } from "next/headers";
import type { Types } from "mongoose";
import { Visitor } from "@/models/analytics";
import {
  getVisitorTokenFromCookie,
  setVisitorCookie,
  signVisitorToken,
  type VisitorTokenPayload,
} from "@/lib/visitor/visitorSession";
import { connectDB } from "@/lib/db";
import { analyzeVisitorHeaders } from "@/utils/visitorDetector";

const TTL_120_DAYS_MS = 1000 * 60 * 60 * 24 * 120;
const SAME_IP_HOURLY_LIMIT = 10;

export interface EnsureVisitorResult {
  visitorId: string;
  visitorKey: string;
  isBot: boolean;
  isNew: boolean;
  isBlocked: boolean;
}

interface VisitorLeanDoc {
  _id: Types.ObjectId;
  visitorKey: string;
  isBot: boolean;
  isBlocked: boolean;
}

/**
 * 1. Non-blocking background activity updater (expiresAt 120 days renew + stats increment)
 */
export function touchVisitorActivity(
  visitorId: Types.ObjectId | string,
  increments?: {
    visitCount?: number;
    totalViews?: number;
    totalLikes?: number;
    totalWatchlist?: number;
  },
): void {
  const now = new Date();
  const updateQuery: Record<string, unknown> = {
    $set: {
      lastSeenAt: now,
      expiresAt: new Date(now.getTime() + TTL_120_DAYS_MS),
    },
  };

  if (increments) {
    const incFields: Record<string, number> = {};
    if (increments.visitCount)
      incFields["stats.visitCount"] = increments.visitCount;
    if (increments.totalViews)
      incFields["stats.totalViews"] = increments.totalViews;
    if (increments.totalLikes)
      incFields["stats.totalLikes"] = increments.totalLikes;
    if (increments.totalWatchlist)
      incFields["stats.totalWatchlist"] = increments.totalWatchlist;

    if (Object.keys(incFields).length > 0) {
      updateQuery.$inc = incFields;
    }
  }

  Visitor.updateOne({ _id: visitorId }, updateQuery)
    .exec()
    .catch((err) => {
      console.error("[touchVisitorActivity] Failed:", err);
    });
}

/**
 * 2. Read-only fast verification for API routes (Like, Watchlist, History)
 * নতুন ডকুমেন্ট তৈরি করবে না—শুধু কুকি ভেরিফাই করবে।
 */
export async function getVerifiedVisitorSession(): Promise<VisitorTokenPayload | null> {
  return await getVisitorTokenFromCookie();
}

/**
 * 3. Create or Resume Visitor Session (Called on app init / session sync API)
 */
export async function ensureVisitorSessionService(options?: {
  incrementVisit?: boolean;
}): Promise<EnsureVisitorResult> {
  await connectDB();

  // Step A: Check existing signed cookie first
  const existingSession = await getVisitorTokenFromCookie();

  if (existingSession) {
    const existingDoc = await Visitor.findById(existingSession.vid)
      .select("_id visitorKey isBot isBlocked")
      .lean<VisitorLeanDoc | null>();

    if (existingDoc) {
      if (existingDoc.isBlocked) {
        return {
          visitorId: existingDoc._id.toString(),
          visitorKey: existingDoc.visitorKey,
          isBot: existingDoc.isBot,
          isNew: false,
          isBlocked: true,
        };
      }

      // Renew 120-day TTL & optionally increment visitCount in background
      touchVisitorActivity(existingDoc._id, {
        visitCount: options?.incrementVisit ? 1 : 0,
      });

      return {
        visitorId: existingDoc._id.toString(),
        visitorKey: existingDoc.visitorKey,
        isBot: existingDoc.isBot,
        isNew: false,
        isBlocked: false,
      };
    }
  }

  // Step B: Analyze headers for new visitor (Human vs AI Agent / Bot)
  const headerList = await headers();
  const detected = analyzeVisitorHeaders(headerList);

  // Step C: Same-IP Anti-Spam Guard (Prevent mass fake session creation)
  if (!detected.isBot && detected.network.ipHash) {
    const oneHourAgo = new Date(Date.now() - 1000 * 60 * 60);
    const recentSessionsFromIp = await Visitor.countDocuments({
      "network.ipHash": detected.network.ipHash,
      createdAt: { $gte: oneHourAgo },
    });

    if (recentSessionsFromIp >= SAME_IP_HOURLY_LIMIT) {
      throw new Error("TOO_MANY_VISITOR_SESSIONS");
    }
  }

  // Step D: Create new Visitor document
  const visitorKey = crypto.randomUUID();
  const now = new Date();

  const newVisitor = await Visitor.create({
    visitorKey,
    actorType: detected.actorType,
    isBot: detected.isBot,
    botName: detected.botName,
    client: detected.client,
    network: detected.network,
    stats: {
      visitCount: 1,
      totalViews: 0,
      totalLikes: 0,
      totalWatchlist: 0,
    },
    isBlocked: false,
    firstSeenAt: now,
    lastSeenAt: now,
    expiresAt: new Date(now.getTime() + TTL_120_DAYS_MS),
  });

  // Step E: Sign JWT & Set httpOnly Cookie (Only for non-bot visitors)
  if (!newVisitor.isBot) {
    try {
      const token = await signVisitorToken({
        vid: newVisitor._id.toString(),
        vkey: newVisitor.visitorKey,
        bot: newVisitor.isBot,
      });
      await setVisitorCookie(token);
    } catch {
      // Ignore if invoked outside a Route Handler / Server Action context
    }
  }

  return {
    visitorId: newVisitor._id.toString(),
    visitorKey: newVisitor.visitorKey,
    isBot: newVisitor.isBot,
    isNew: true,
    isBlocked: false,
  };
}