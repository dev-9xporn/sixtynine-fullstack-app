import fs from "fs";
import path from "path";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { Media } from "@/models/media.model";
import { EntityStats, Visitor } from "@/models/analytics";
import type { DeviceCategory, EntityTargetType } from "@/schemas/analytics";

interface BufferedMediaTargets {
  slug?: string;
  categorySlugs: string[];
  tagSlugs: string[];
  studioSlugs: string[];
  modelSlugs: string[];
}

interface PendingEntityEntry {
  targetType: EntityTargetType;
  targetSlug: string;
  deviceType: DeviceCategory;
  count: number;
}

interface CrashRecoverySnapshot {
  savedAt: string;
  mediaViews: Array<[string, number]>;
  visitorViews: Array<[string, number]>;
  entityPlays: PendingEntityEntry[];
}

// =========================================================================
// 1. Configuration & Crash-Recovery Disk Path
// =========================================================================

const FLUSH_INTERVAL_MS = 30_000; // Flush every 30 seconds
const MAX_BATCH_SIZE = 100; // Or immediately when 100 distinct videos accumulate
const DEDUP_WINDOW_MS = 30 * 60 * 1000; // 30-minute per-visitor view deduplication
const MAX_DEDUP_ENTRIES = 25_000;
const TAXONOMY_CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const MAX_TAXONOMY_CACHE = 5_000;

const RECOVERY_DIR = path.join(process.cwd(), ".cache");
const RECOVERY_FILE = path.join(RECOVERY_DIR, "view-buffer-wal.json");
const RECOVERY_TEMP_FILE = `${RECOVERY_FILE}.tmp`;

// =========================================================================
// 2. In-Memory Aggregation Stores
// =========================================================================

const recentViewDedup = new Map<string, number>();
const pendingMediaViews = new Map<string, number>();
const pendingVisitorViews = new Map<string, number>();
const pendingEntityPlays = new Map<string, PendingEntityEntry>();

const mediaTargetsCache = new Map<
  string,
  { data: BufferedMediaTargets; expiresAt: number }
>();

let flushTimer: ReturnType<typeof setTimeout> | null = null;
let isFlushing = false;
let hasRecoveredFromDisk = false;

// =========================================================================
// 3. Disk Snapshot & Auto-Cleanup Helpers
// =========================================================================

/**
 * Deletes the recovery WAL file (and any leftover temp file) immediately
 * once buffered data has been successfully flushed to MongoDB.
 */
function clearDiskRecoveryFile(): void {
  try {
    if (fs.existsSync(RECOVERY_FILE)) {
      fs.unlinkSync(RECOVERY_FILE);
    }
    if (fs.existsSync(RECOVERY_TEMP_FILE)) {
      fs.unlinkSync(RECOVERY_TEMP_FILE);
    }
  } catch (err) {
    console.error("[ViewBuffer] Failed to clean recovery WAL file:", err);
  }
}

function persistBufferToDiskSync(): void {
  if (
    pendingMediaViews.size === 0 &&
    pendingVisitorViews.size === 0 &&
    pendingEntityPlays.size === 0
  ) {
    clearDiskRecoveryFile();
    return;
  }

  try {
    if (!fs.existsSync(RECOVERY_DIR)) {
      fs.mkdirSync(RECOVERY_DIR, { recursive: true });
    }

    const snapshot: CrashRecoverySnapshot = {
      savedAt: new Date().toISOString(),
      mediaViews: Array.from(pendingMediaViews.entries()),
      visitorViews: Array.from(pendingVisitorViews.entries()),
      entityPlays: Array.from(pendingEntityPlays.values()),
    };

    fs.writeFileSync(RECOVERY_TEMP_FILE, JSON.stringify(snapshot), "utf8");
    fs.renameSync(RECOVERY_TEMP_FILE, RECOVERY_FILE);
  } catch (err) {
    console.error("[ViewBuffer] Disk snapshot failed:", err);
  }
}

function restoreBufferFromDiskIfExists(): void {
  if (hasRecoveredFromDisk) return;
  hasRecoveredFromDisk = true;

  try {
    if (!fs.existsSync(RECOVERY_FILE)) {
      clearDiskRecoveryFile();
      return;
    }

    const raw = fs.readFileSync(RECOVERY_FILE, "utf8");
    const parsed = JSON.parse(raw) as CrashRecoverySnapshot;

    for (const [id, count] of parsed.mediaViews || []) {
      if (count > 0) {
        pendingMediaViews.set(id, (pendingMediaViews.get(id) || 0) + count);
      }
    }

    for (const [vid, count] of parsed.visitorViews || []) {
      if (count > 0) {
        pendingVisitorViews.set(
          vid,
          (pendingVisitorViews.get(vid) || 0) + count,
        );
      }
    }

    for (const entry of parsed.entityPlays || []) {
      if (entry.count > 0) {
        const key = `${entry.targetType}:${entry.targetSlug}:${entry.deviceType}`;
        const existing = pendingEntityPlays.get(key);
        if (existing) {
          existing.count += entry.count;
        } else {
          pendingEntityPlays.set(key, { ...entry });
        }
      }
    }

    // Remove the file after loading into memory; if flush fails, it will be re-persisted safely
    clearDiskRecoveryFile();

    if (pendingMediaViews.size > 0) {
      void flushBufferedViews();
    }
  } catch (err) {
    console.error("[ViewBuffer] Disk recovery failed:", err);
  }
}

// =========================================================================
// 4. Deduplication & Taxonomy Resolution
// =========================================================================

/**
 * Prevents the same visitor from inflating view counts on repeated page refreshes
 * within a 30-minute window.
 */
export function shouldCountUniqueView(
  visitorId: string,
  mediaId: string,
): boolean {
  const key = `${visitorId}:${mediaId}`;
  const now = Date.now();
  const expiresAt = recentViewDedup.get(key);

  if (expiresAt && expiresAt > now) {
    return false;
  }

  if (recentViewDedup.size >= MAX_DEDUP_ENTRIES) {
    const oldestKey = recentViewDedup.keys().next().value;
    if (oldestKey) recentViewDedup.delete(oldestKey);
  }

  recentViewDedup.set(key, now + DEDUP_WINDOW_MS);
  return true;
}

async function resolveMediaTaxonomyTargets(
  mediaId: string,
): Promise<BufferedMediaTargets | null> {
  const now = Date.now();
  const cached = mediaTargetsCache.get(mediaId);
  if (cached && cached.expiresAt > now) {
    return cached.data;
  }

  const mediaDoc = await Media.findById(mediaId)
    .select("slug category tags playlists persons")
    .populate("category.id", "slug")
    .populate("playlists", "slug")
    .populate("persons", "slug")
    .lean<{
      slug?: string;
      category?: Array<{ slug?: string; id?: { slug?: string } }>;
      tags?: Array<{ slug?: string }>;
      playlists?: Array<{ slug?: string }>;
      persons?: Array<{ slug?: string }>;
    } | null>();

  if (!mediaDoc) return null;

  const data: BufferedMediaTargets = {
    slug: mediaDoc.slug,
    categorySlugs: (mediaDoc.category || [])
      .map((c) => c.slug || c.id?.slug)
      .filter((s): s is string => Boolean(s)),
    tagSlugs: (mediaDoc.tags || [])
      .map((t) => t.slug)
      .filter((s): s is string => Boolean(s)),
    studioSlugs: (mediaDoc.playlists || [])
      .map((pl) => pl.slug)
      .filter((s): s is string => Boolean(s)),
    modelSlugs: (mediaDoc.persons || [])
      .map((p) => p.slug)
      .filter((s): s is string => Boolean(s)),
  };

  if (mediaTargetsCache.size >= MAX_TAXONOMY_CACHE) {
    const oldestKey = mediaTargetsCache.keys().next().value;
    if (oldestKey) mediaTargetsCache.delete(oldestKey);
  }

  mediaTargetsCache.set(mediaId, {
    data,
    expiresAt: now + TAXONOMY_CACHE_TTL_MS,
  });

  return data;
}

// =========================================================================
// 5. Public Enqueue & Atomic Bulk Flush
// =========================================================================

export async function queueBufferedVideoView(
  visitorId: string,
  mediaId: string,
  deviceType: DeviceCategory = "unknown",
): Promise<void> {
  restoreBufferFromDiskIfExists();

  pendingMediaViews.set(mediaId, (pendingMediaViews.get(mediaId) || 0) + 1);
  pendingVisitorViews.set(
    visitorId,
    (pendingVisitorViews.get(visitorId) || 0) + 1,
  );

  const targets = await resolveMediaTaxonomyTargets(mediaId);
  if (targets) {
    const normalizedDevice: DeviceCategory =
      deviceType === "mobile" ||
      deviceType === "desktop" ||
      deviceType === "tablet" ||
      deviceType === "smart_tv"
        ? deviceType
        : "unknown";

    const pushEntity = (targetType: EntityTargetType, targetSlug: string) => {
      const normalizedSlug = targetSlug.trim().toLowerCase();
      if (!normalizedSlug) return;

      const mapKey = `${targetType}:${normalizedSlug}:${normalizedDevice}`;
      const existing = pendingEntityPlays.get(mapKey);
      if (existing) {
        existing.count += 1;
      } else {
        pendingEntityPlays.set(mapKey, {
          targetType,
          targetSlug: normalizedSlug,
          deviceType: normalizedDevice,
          count: 1,
        });
      }
    };

    if (targets.slug) pushEntity("media", targets.slug);
    targets.categorySlugs.forEach((s) => pushEntity("category", s));
    targets.tagSlugs.forEach((s) => pushEntity("tag", s));
    targets.studioSlugs.forEach((s) => pushEntity("studio", s));
    targets.modelSlugs.forEach((s) => pushEntity("model", s));
  }

  if (pendingMediaViews.size >= MAX_BATCH_SIZE) {
    void flushBufferedViews();
    return;
  }

  if (!flushTimer) {
    flushTimer = setTimeout(() => {
      flushTimer = null;
      void flushBufferedViews();
    }, FLUSH_INTERVAL_MS);
  }
}

export async function flushBufferedViews(): Promise<void> {
  if (isFlushing) return;
  if (
    pendingMediaViews.size === 0 &&
    pendingVisitorViews.size === 0 &&
    pendingEntityPlays.size === 0
  ) {
    clearDiskRecoveryFile();
    return;
  }

  isFlushing = true;

  const mediaBatch = Array.from(pendingMediaViews.entries());
  const visitorBatch = Array.from(pendingVisitorViews.entries());
  const entityBatch = Array.from(pendingEntityPlays.values());

  pendingMediaViews.clear();
  pendingVisitorViews.clear();
  pendingEntityPlays.clear();

  try {
    await connectDB();

    const now = new Date();
    const tasks: Promise<unknown>[] = [];

    // 1. Bulk increment Media views WITHOUT modifying updatedAt
    if (mediaBatch.length > 0) {
      tasks.push(
        Media.bulkWrite(
          mediaBatch.map(([id, count]) => ({
            updateOne: {
              filter: { _id: new Types.ObjectId(id) },
              update: { $inc: { "views.real": count } },
            },
          })),
          { ordered: false, timestamps: false },
        ),
      );
    }

    // 2. Bulk increment Visitor totalViews
    if (visitorBatch.length > 0) {
      tasks.push(
        Visitor.bulkWrite(
          visitorBatch.map(([vid, count]) => ({
            updateOne: {
              filter: { _id: new Types.ObjectId(vid) },
              update: { $inc: { "stats.totalViews": count } },
            },
          })),
          { ordered: false },
        ),
      );
    }

    // 3. Single batched EntityStats bulkWrite with E11000 concurrent upsert retry
    if (entityBatch.length > 0) {
      const buildEntityOps = (upsert: boolean) =>
        entityBatch.map((item) => ({
          updateOne: {
            filter: {
              targetType: item.targetType,
              targetSlug: item.targetSlug,
            },
            update: {
              $inc: {
                totalVideoPlays: item.count,
                [`deviceBreakdown.${item.deviceType}`]: item.count,
              },
              $set: {
                lastInteractedAt: now,
              },
            },
            upsert,
          },
        }));

      tasks.push(
        EntityStats.bulkWrite(buildEntityOps(true), { ordered: false }).catch(
          async (err: unknown) => {
            if (
              typeof err === "object" &&
              err !== null &&
              "code" in err &&
              (err as { code?: number }).code === 11000
            ) {
              await EntityStats.bulkWrite(buildEntityOps(false), {
                ordered: false,
              });
            } else {
              throw err;
            }
          },
        ),
      );
    }

    await Promise.all(tasks);

    // Clean up any leftover WAL recovery file immediately after successful DB flush
    clearDiskRecoveryFile();
  } catch (error) {
    // Re-queue failed increments back into memory and persist to disk as safety net
    for (const [id, count] of mediaBatch) {
      pendingMediaViews.set(id, (pendingMediaViews.get(id) || 0) + count);
    }
    for (const [vid, count] of visitorBatch) {
      pendingVisitorViews.set(vid, (pendingVisitorViews.get(vid) || 0) + count);
    }
    for (const item of entityBatch) {
      const key = `${item.targetType}:${item.targetSlug}:${item.deviceType}`;
      const existing = pendingEntityPlays.get(key);
      if (existing) {
        existing.count += item.count;
      } else {
        pendingEntityPlays.set(key, { ...item });
      }
    }

    persistBufferToDiskSync();
    console.error("[ViewBuffer] Bulk flush failed, saved recovery WAL:", error);
  } finally {
    isFlushing = false;
  }
}

// =========================================================================
// 6. Startup Recovery & Graceful Process Shutdown Hooks
// =========================================================================

if (typeof process !== "undefined") {
  restoreBufferFromDiskIfExists();

  const handleShutdown = () => {
    persistBufferToDiskSync();
  };

  process.once("SIGTERM", handleShutdown);
  process.once("SIGINT", handleShutdown);
  process.once("beforeExit", handleShutdown);
}
