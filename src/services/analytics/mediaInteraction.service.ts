import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { Media } from "@/models/media.model";
import { MediaInteraction, Visitor } from "@/models/analytics";
import {
  ensureVisitorSessionService,
  getVerifiedVisitorSession,
} from "@/services/visitor/visitor.service";
import type { DeviceCategory } from "@/schemas/analytics";
import { getStorageFileUrl } from "@/utils/url";
import { getHighestQuality } from "@/utils/video-quality";
import { calculateMetric } from "@/utils/metrics";
import { cleanFilenameToTitle } from "@/utils/formatFilename";
import { toTitleCase } from "@/utils/formatString";
import { revalidateTag } from "next/cache";
import { CACHE_TAGS } from "@/constants/cacheTags";
import {
  queueBufferedVideoView,
  shouldCountUniqueView,
} from "@/lib/analytics/view-buffer";

// ==========================================
// Helper: Resolve Active Visitor ID
// ==========================================
async function resolveVisitorContext(): Promise<{
  visitorId: string;
  isBot: boolean;
} | null> {
  const existing = await getVerifiedVisitorSession();
  if (existing) {
    return { visitorId: existing.vid, isBot: existing.bot };
  }
  try {
    const created = await ensureVisitorSessionService({
      incrementVisit: false,
    });
    if (created.isBlocked) return null;
    return { visitorId: created.visitorId, isBot: created.isBot };
  } catch {
    return null;
  }
}

// ==========================================
// 1. Toggle Media Like (Atomic + Counter Guard)
// ==========================================
export async function toggleMediaLikeService(
  mediaId: string,
  action: "like" | "unlike",
): Promise<{ success: boolean; isLiked: boolean; reason?: string }> {
  const ctx = await resolveVisitorContext();
  if (!ctx || ctx.isBot) {
    return { success: false, isLiked: false, reason: "INVALID_OR_BOT_VISITOR" };
  }

  await connectDB();

  const visitorObjId = new Types.ObjectId(ctx.visitorId);
  const mediaObjId = new Types.ObjectId(mediaId);
  const targetLiked = action === "like";
  const now = new Date();

  const filter = { visitorId: visitorObjId, mediaId: mediaObjId };
  const update = {
    $set: {
      isLiked: targetLiked,
      likedAt: targetLiked ? now : null,
    },
  };

  let previousDoc: { isLiked?: boolean } | null = null;

  try {
    previousDoc = await MediaInteraction.findOneAndUpdate(filter, update, {
      upsert: true,
      returnDocument: "before",
      select: "isLiked",
    }).lean<{ isLiked?: boolean } | null>();
  } catch (err: unknown) {
    if (
      typeof err === "object" &&
      err !== null &&
      "code" in err &&
      (err as { code?: number }).code === 11000
    ) {
      previousDoc = await MediaInteraction.findOneAndUpdate(filter, update, {
        returnDocument: "before",
        select: "isLiked",
      }).lean<{ isLiked?: boolean } | null>();
    } else {
      throw err;
    }
  }

  const wasLiked = Boolean(previousDoc?.isLiked);

  if (wasLiked !== targetLiked) {
    const delta = targetLiked ? 1 : -1;

    const mediaFilter: Record<string, unknown> = { _id: mediaObjId };
    if (delta < 0) {
      mediaFilter["likes.real"] = { $gt: 0 };
    }

    const visitorFilter: Record<string, unknown> = { _id: visitorObjId };
    if (delta < 0) {
      visitorFilter["stats.totalLikes"] = { $gt: 0 };
    }

    const [updatedMedia] = await Promise.all([
      Media.findOneAndUpdate(
        mediaFilter,
        { $inc: { "likes.real": delta } },
        { returnDocument: "after", select: "slug", timestamps: false },
      ).lean<{ slug?: string } | null>(),
      Visitor.updateOne(visitorFilter, { $inc: { "stats.totalLikes": delta } }),
    ]);

    if (updatedMedia?.slug) {
      revalidateTag(CACHE_TAGS.videoWatch(updatedMedia.slug), "max");
    }
    revalidateTag(CACHE_TAGS.VIDEOS, "max");
  }

  return { success: true, isLiked: targetLiked };
}

// ==========================================
// 2. Toggle Media Watchlist (Bookmark)
// ==========================================
export async function toggleMediaWatchlistService(
  mediaId: string,
  action: "add" | "remove",
): Promise<{ success: boolean; isWatchlisted: boolean; reason?: string }> {
  const ctx = await resolveVisitorContext();
  if (!ctx || ctx.isBot) {
    return {
      success: false,
      isWatchlisted: false,
      reason: "INVALID_OR_BOT_VISITOR",
    };
  }

  await connectDB();

  const visitorObjId = new Types.ObjectId(ctx.visitorId);
  const mediaObjId = new Types.ObjectId(mediaId);
  const targetWatchlisted = action === "add";
  const now = new Date();

  const filter = { visitorId: visitorObjId, mediaId: mediaObjId };
  const update = {
    $set: {
      isWatchlisted: targetWatchlisted,
      watchlistedAt: targetWatchlisted ? now : null,
    },
  };

  try {
    await MediaInteraction.updateOne(filter, update, { upsert: true });
  } catch (err: unknown) {
    if (
      typeof err === "object" &&
      err !== null &&
      "code" in err &&
      (err as { code?: number }).code === 11000
    ) {
      await MediaInteraction.updateOne(filter, update);
    } else {
      throw err;
    }
  }

  return { success: true, isWatchlisted: targetWatchlisted };
}

// ==========================================
// 3. Record Video Play & Watch Progress (High-Concurrency Optimized)
// ==========================================
export async function recordMediaWatchService(
  mediaId: string,
  input: { progressSeconds?: number; incrementView?: boolean },
): Promise<{ success: boolean; reason?: string }> {
  const ctx = await resolveVisitorContext();
  if (!ctx || ctx.isBot) {
    return { success: false, reason: "INVALID_OR_BOT_VISITOR" };
  }

  await connectDB();

  const visitorObjId = new Types.ObjectId(ctx.visitorId);
  const mediaObjId = new Types.ObjectId(mediaId);
  const now = new Date();
  const progress = Math.max(0, Math.floor(input.progressSeconds ?? 0));

  // Deduplicate rapid page refreshes (1 unique view per visitor/media every 30 mins)
  const isUniquePlay =
    Boolean(input.incrementView) &&
    shouldCountUniqueView(ctx.visitorId, mediaId);

  const filter = { visitorId: visitorObjId, mediaId: mediaObjId };
  const update: Record<string, unknown> = {
    $set: {
      isWatched: true,
      lastWatchedAt: now,
      watchProgress: progress, // Allows resetting to 0 when played fresh from Home
    },
    ...(isUniquePlay ? { $inc: { watchCount: 1 } } : {}),
  };

  try {
    await MediaInteraction.updateOne(filter, update, { upsert: true });
  } catch (err: unknown) {
    if (
      typeof err === "object" &&
      err !== null &&
      "code" in err &&
      (err as { code?: number }).code === 11000
    ) {
      await MediaInteraction.updateOne(filter, update);
    } else {
      throw err;
    }
  }

  // Queue view & entity analytics in memory buffer instead of locking Media doc on every play
  if (isUniquePlay) {
    const visitorDoc = await Visitor.findById(visitorObjId)
      .select("client.deviceType")
      .lean<{ client?: { deviceType?: DeviceCategory } } | null>();

    await queueBufferedVideoView(
      ctx.visitorId,
      mediaId,
      visitorDoc?.client?.deviceType ?? "unknown",
    );
  }

  return { success: true };
}

// ==========================================
// Helper: Map Populated Media Doc to Frontend Card Shape
// ==========================================
function formatPopulatedMediaCard(m: Record<string, unknown>) {
  const resolutions = m.activeResolutions as string[] | undefined;
  const quality =
    Array.isArray(resolutions) && resolutions.length > 0
      ? getHighestQuality(resolutions)
      : "1080p";

  const personsRaw = Array.isArray(m.persons) ? m.persons : [];
  const playlistsRaw = Array.isArray(m.playlists) ? m.playlists : [];

  const thumbs = m.thumbnails as { grid?: { key?: string } } | undefined;
  const preview = m.previewVideo as { selected?: { key?: string } } | undefined;

  return {
    id: String(m._id),
    title: cleanFilenameToTitle(String(m.title || "")),
    slug: String(m.slug || ""),
    thumbnailUrl: getStorageFileUrl(thumbs?.grid?.key || null),
    previewVideoUrl: getStorageFileUrl(preview?.selected?.key || null),
    duration: Number(m.duration || 0),
    durationSeconds: Number(m.duration || 0),
    quality: quality || "1080p",
    views: calculateMetric(m.views as { initial?: number; real?: number }),
    likes: calculateMetric(m.likes as { initial?: number; real?: number }),
    studios: playlistsRaw.map((pl: Record<string, unknown>) => ({
      id: String(pl._id || ""),
      name: toTitleCase(String(pl.name || "")),
      slug: String(pl.slug || ""),
    })),
    models: personsRaw.map((p: Record<string, unknown>) => ({
      id: String(p._id || ""),
      name: toTitleCase(String(p.name || "")),
      slug: String(p.slug || ""),
    })),
  };
}

// ==========================================
// 4. Get Visitor Interaction Summary (IDs + Watchlist Drawer Items)
// ==========================================
export async function getVisitorInteractionSummaryService() {
  const session = await getVerifiedVisitorSession();
  if (!session || session.bot) {
    return {
      likedIds: [] as string[],
      watchlistedIds: [] as string[],
      watchlistItems: [],
    };
  }

  await connectDB();
  const visitorObjId = new Types.ObjectId(session.vid);

  const [likedDocs, watchlistDocs] = await Promise.all([
    MediaInteraction.find({ visitorId: visitorObjId, isLiked: true })
      .select("mediaId -_id")
      .lean<Array<{ mediaId: Types.ObjectId }>>(),
    MediaInteraction.find({ visitorId: visitorObjId, isWatchlisted: true })
      .sort({ watchlistedAt: -1 })
      .limit(50)
      .populate({
        path: "mediaId",
        select:
          "_id title slug views likes activeResolutions duration thumbnails.grid.key previewVideo.selected.key persons playlists status isDeleted",
        populate: [
          { path: "playlists", select: "_id name slug" },
          { path: "persons", select: "_id name slug" },
        ],
      })
      .lean<
        Array<{
          watchlistedAt: Date | null;
          mediaId: Record<string, unknown> | null;
        }>
      >(),
  ]);

  const likedIds = likedDocs.map((d) => d.mediaId.toString());

  const validWatchlist = watchlistDocs.filter(
    (doc) =>
      doc.mediaId &&
      doc.mediaId.status === "published" &&
      doc.mediaId.isDeleted !== true,
  );

  const watchlistedIds = validWatchlist.map((doc) =>
    String((doc.mediaId as { _id: Types.ObjectId })._id),
  );

  const watchlistItems = validWatchlist.map((doc) => {
    const formatted = formatPopulatedMediaCard(
      doc.mediaId as Record<string, unknown>,
    );
    return {
      ...formatted,
      duration: String(formatted.duration),
      watchlistedAt: doc.watchlistedAt,
    };
  });

  return {
    likedIds,
    watchlistedIds,
    watchlistItems,
  };
}

// ==========================================
// 5. Get Paginated Watch History & Clear History
// ==========================================
export async function getVisitorWatchHistoryService(page = 1, limit = 24) {
  const session = await getVerifiedVisitorSession();
  if (!session || session.bot) {
    return {
      items: [],
      currentPage: page,
      totalPages: 1,
      totalVideos: 0,
      limit,
    };
  }

  await connectDB();
  const visitorObjId = new Types.ObjectId(session.vid);
  const skip = (page - 1) * limit;

  const [totalVideos, historyDocs] = await Promise.all([
    MediaInteraction.countDocuments({
      visitorId: visitorObjId,
      isWatched: true,
    }),
    MediaInteraction.find({ visitorId: visitorObjId, isWatched: true })
      .sort({ lastWatchedAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate({
        path: "mediaId",
        select:
          "_id title slug views likes activeResolutions duration thumbnails.grid.key previewVideo.selected.key persons playlists status isDeleted",
        populate: [
          { path: "playlists", select: "_id name slug" },
          { path: "persons", select: "_id name slug" },
        ],
      })
      .lean<
        Array<{
          watchProgress: number;
          watchCount: number;
          lastWatchedAt: Date | null;
          mediaId: Record<string, unknown> | null;
        }>
      >(),
  ]);

  const items = historyDocs
    .filter(
      (doc) =>
        doc.mediaId &&
        doc.mediaId.status === "published" &&
        doc.mediaId.isDeleted !== true,
    )
    .map((doc) => {
      const formatted = formatPopulatedMediaCard(
        doc.mediaId as Record<string, unknown>,
      );
      return {
        ...formatted,
        watchProgress: Number(doc.watchProgress || 0),
        watchCount: Number(doc.watchCount || 1),
        lastWatchedAt: doc.lastWatchedAt,
      };
    });

  return {
    items,
    currentPage: page,
    totalPages: Math.max(1, Math.ceil(totalVideos / limit)),
    totalVideos,
    limit,
  };
}

export async function clearVisitorWatchHistoryService(mediaId?: string) {
  const session = await getVerifiedVisitorSession();
  if (!session || session.bot) return { success: false };

  await connectDB();
  const visitorObjId = new Types.ObjectId(session.vid);

  const filter: Record<string, unknown> = {
    visitorId: visitorObjId,
    isWatched: true,
  };
  if (mediaId && Types.ObjectId.isValid(mediaId)) {
    filter.mediaId = new Types.ObjectId(mediaId);
  }

  await MediaInteraction.updateMany(filter, {
    $set: {
      isWatched: false,
      watchProgress: 0,
      lastWatchedAt: null,
    },
  });

  return { success: true };
}
