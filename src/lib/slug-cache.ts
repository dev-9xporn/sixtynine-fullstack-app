import { connectDB } from "@/lib/db";
import { Media } from "@/models/media.model";
import { Category } from "@/models/category.model";
import { Person } from "@/models/person.model";
import { Playlist } from "@/models/playlist.model";

export type SlugEntityType = "media" | "category" | "person" | "playlist";

interface CacheBucket {
  validSlugs: Set<string>;
  /** Maps fake/non-existent slugs to expiration timestamps (ms) to block bot floods */
  invalidSlugs: Map<string, number>;
  lastSyncedAt: number;
  syncPromise: Promise<void> | null;
}

const VALID_CACHE_TTL_MS = 5 * 60 * 1000; // Refresh valid slug set every 5 minutes
const INVALID_CACHE_TTL_MS = 10 * 60 * 1000; // Cache negative (404) slugs for 10 minutes
const MAX_INVALID_ENTRIES = 10_000; // Upper memory cap per entity bucket

const buckets: Record<SlugEntityType, CacheBucket> = {
  media: {
    validSlugs: new Set(),
    invalidSlugs: new Map(),
    lastSyncedAt: 0,
    syncPromise: null,
  },
  category: {
    validSlugs: new Set(),
    invalidSlugs: new Map(),
    lastSyncedAt: 0,
    syncPromise: null,
  },
  person: {
    validSlugs: new Set(),
    invalidSlugs: new Map(),
    lastSyncedAt: 0,
    syncPromise: null,
  },
  playlist: {
    validSlugs: new Set(),
    invalidSlugs: new Map(),
    lastSyncedAt: 0,
    syncPromise: null,
  },
};

/**
 * Fetches all active/published slugs for an entity collection using a distinct index scan.
 */
async function fetchSlugsFromDB(type: SlugEntityType): Promise<string[]> {
  await connectDB();
  switch (type) {
    case "media":
      return Media.find({ status: "published", isDeleted: false }).distinct(
        "slug",
      );
    case "category":
      return Category.find().distinct("slug");
    case "person":
      return Person.find({ isDeleted: false, status: "active" }).distinct(
        "slug",
      );
    case "playlist":
      return Playlist.find({ isDeleted: false, status: "active" }).distinct(
        "slug",
      );
  }
}

/**
 * Ensures the in-memory slug bucket is within its TTL window.
 * Coalesces concurrent refreshes into a single DB query (thundering herd protection).
 */
async function ensureBucketFresh(type: SlugEntityType): Promise<void> {
  const bucket = buckets[type];
  const now = Date.now();

  if (now - bucket.lastSyncedAt < VALID_CACHE_TTL_MS) {
    return;
  }

  if (!bucket.syncPromise) {
    bucket.syncPromise = (async () => {
      try {
        const slugs = await fetchSlugsFromDB(type);
        bucket.validSlugs = new Set(
          slugs.filter(Boolean).map((s) => s.trim().toLowerCase()),
        );
        bucket.lastSyncedAt = Date.now();
      } finally {
        bucket.syncPromise = null;
      }
    })();
  }

  await bucket.syncPromise;
}

/**
 * Validates whether a slug exists for the given entity without hitting MongoDB on repeated requests.
 * Uses a two-tier in-memory positive Set and bounded negative Map before falling back to a single indexed lookup.
 */
export async function isValidSlug(
  type: SlugEntityType,
  rawSlug: string,
): Promise<boolean> {
  const slug = rawSlug.trim().toLowerCase();
  if (!slug || slug.length > 200) return false;

  const bucket = buckets[type];
  const now = Date.now();

  // 1. Fast path: O(1) positive cache lookup (0ms)
  if (bucket.validSlugs.has(slug)) {
    return true;
  }

  // 2. Fast path: O(1) negative cache lookup to deflect repeated 404/bot scans
  const invalidExpiry = bucket.invalidSlugs.get(slug);
  if (invalidExpiry) {
    if (invalidExpiry > now) {
      return false;
    }
    bucket.invalidSlugs.delete(slug);
  }

  // 3. Refresh stale bucket and re-check positive set
  await ensureBucketFresh(type);
  if (bucket.validSlugs.has(slug)) {
    bucket.invalidSlugs.delete(slug);
    return true;
  }

  // 4. Single indexed existence check for newly published items not yet in the 5-minute snapshot
  await connectDB();
  let exists = null;
  if (type === "media") {
    exists = await Media.exists({
      slug,
      status: "published",
      isDeleted: false,
    });
  } else if (type === "category") {
    exists = await Category.exists({ slug });
  } else if (type === "person") {
    exists = await Person.exists({ slug, isDeleted: false, status: "active" });
  } else if (type === "playlist") {
    exists = await Playlist.exists({
      slug,
      isDeleted: false,
      status: "active",
    });
  }

  if (exists) {
    bucket.validSlugs.add(slug);
    bucket.invalidSlugs.delete(slug);
    return true;
  }

  // 5. Store non-existent slug in bounded FIFO negative cache
  if (bucket.invalidSlugs.size >= MAX_INVALID_ENTRIES) {
    const oldestKey = bucket.invalidSlugs.keys().next().value;
    if (oldestKey) bucket.invalidSlugs.delete(oldestKey);
  }
  bucket.invalidSlugs.set(slug, now + INVALID_CACHE_TTL_MS);

  return false;
}

/**
 * Updates or invalidates the in-memory slug cache when content is published, updated, or deleted.
 */
export function invalidateSlugCache(
  type?: SlugEntityType,
  specificSlug?: string,
  action: "add" | "remove" = "add",
): void {
  if (type && specificSlug) {
    const clean = specificSlug.trim().toLowerCase();
    if (action === "remove") {
      buckets[type].validSlugs.delete(clean);
      buckets[type].invalidSlugs.set(clean, Date.now() + INVALID_CACHE_TTL_MS);
    } else {
      buckets[type].validSlugs.add(clean);
      buckets[type].invalidSlugs.delete(clean);
    }
    return;
  }

  const targets: SlugEntityType[] = type
    ? [type]
    : ["media", "category", "person", "playlist"];

  for (const t of targets) {
    buckets[t].lastSyncedAt = 0;
  }
}