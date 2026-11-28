import { connectDB } from "@/lib/db";
import { EntityStats, Visitor } from "@/models/analytics";
import { getVerifiedVisitorSession } from "@/services/visitor/visitor.service";
import type { DeviceCategory, EntityTargetType } from "@/schemas/analytics";

export type EntityEventType = "click" | "pageView" | "videoPlay";

export interface TrackEntityEventInput {
  targetType: EntityTargetType;
  targetSlug: string;
  eventType: EntityEventType;
}

/**
 * Records a single entity interaction event (`click`, `pageView`, or `videoPlay`)
 * using an atomic upsert with concurrent first-insert (`E11000`) retry protection.
 */
export async function trackEntityEventService(
  input: TrackEntityEventInput,
): Promise<{ tracked: boolean; reason?: string }> {
  // 1. Verify visitor session and filter out bots/crawlers
  const session = await getVerifiedVisitorSession();
  if (!session || session.bot) {
    return { tracked: false, reason: "BOT_OR_NO_SESSION" };
  }

  await connectDB();

  // 2. Resolve visitor device category and block status
  const visitor = await Visitor.findById(session.vid)
    .select("client.deviceType isBlocked")
    .lean<{
      client?: { deviceType?: DeviceCategory };
      isBlocked?: boolean;
    } | null>();

  if (!visitor || visitor.isBlocked) {
    return { tracked: false, reason: "BLOCKED_OR_INVALID_VISITOR" };
  }

  const rawDevice = visitor.client?.deviceType;
  const deviceKey =
    rawDevice === "mobile" ||
    rawDevice === "desktop" ||
    rawDevice === "tablet" ||
    rawDevice === "smart_tv"
      ? rawDevice
      : "unknown";

  // 3. Map interaction event type to its corresponding counter field
  const counterField =
    input.eventType === "click"
      ? "totalClicks"
      : input.eventType === "pageView"
        ? "totalPageViews"
        : "totalVideoPlays";

  // 4. Perform atomic upsert with concurrent E11000 duplicate-key retry guard
  const filter = {
    targetType: input.targetType,
    targetSlug: input.targetSlug.trim().toLowerCase(),
  };
  const update = {
    $inc: {
      [counterField]: 1,
      [`deviceBreakdown.${deviceKey}`]: 1,
    },
    $set: {
      lastInteractedAt: new Date(),
    },
  };

  try {
    await EntityStats.updateOne(filter, update, { upsert: true });
  } catch (err: unknown) {
    // Retry without upsert if a concurrent request created the document milliseconds earlier
    if (
      typeof err === "object" &&
      err !== null &&
      "code" in err &&
      (err as { code?: number }).code === 11000
    ) {
      await EntityStats.updateOne(filter, update);
    } else {
      throw err;
    }
  }

  return { tracked: true };
}

/**
 * Atomically increments `totalVideoPlays` across all entities linked to a video
 * (Media, Categories, Tags, Studios, and Models) in a single bulk write operation.
 */
export async function incrementEntitiesVideoPlayBulk(
  targets: Array<{ targetType: EntityTargetType; targetSlug: string }>,
  deviceType?: DeviceCategory,
): Promise<void> {
  if (!targets.length) return;

  // Deduplicate targets by `targetType:targetSlug` to prevent double-counting on duplicate tags/categories
  const uniqueTargets = Array.from(
    new Map(
      targets
        .filter((t) => Boolean(t.targetSlug?.trim()))
        .map((t) => {
          const normalizedSlug = t.targetSlug.trim().toLowerCase();
          return [
            `${t.targetType}:${normalizedSlug}`,
            { targetType: t.targetType, targetSlug: normalizedSlug },
          ];
        }),
    ).values(),
  );

  if (!uniqueTargets.length) return;

  await connectDB();

  const deviceKey =
    deviceType === "mobile" ||
    deviceType === "desktop" ||
    deviceType === "tablet" ||
    deviceType === "smart_tv"
      ? deviceType
      : "unknown";

  const now = new Date();

  const buildOps = (upsert: boolean) =>
    uniqueTargets.map((t) => ({
      updateOne: {
        filter: {
          targetType: t.targetType,
          targetSlug: t.targetSlug,
        },
        update: {
          $inc: {
            totalVideoPlays: 1,
            [`deviceBreakdown.${deviceKey}`]: 1,
          },
          $set: {
            lastInteractedAt: now,
          },
        },
        upsert,
      },
    }));

  try {
    await EntityStats.bulkWrite(buildOps(true), { ordered: false });
  } catch (err: unknown) {
    // Retry bulk updates without upsert if concurrent inserts triggered an E11000 collision
    if (
      typeof err === "object" &&
      err !== null &&
      "code" in err &&
      (err as { code?: number }).code === 11000
    ) {
      await EntityStats.bulkWrite(buildOps(false), { ordered: false });
    } else {
      throw err;
    }
  }
}