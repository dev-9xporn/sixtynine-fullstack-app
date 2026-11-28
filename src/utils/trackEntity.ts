export type TrackableEntityType =
  | "category"
  | "tag"
  | "studio"
  | "model"
  | "media";

export type TrackableEventType = "click" | "pageView" | "videoPlay";

export function sendEntityEvent(
  targetType: TrackableEntityType,
  targetSlug: string,
  eventType: TrackableEventType,
): void {
  if (typeof window === "undefined" || !targetSlug) return;

  const payload = JSON.stringify({
    targetType,
    targetSlug: targetSlug.trim().toLowerCase(),
    eventType,
  });

  const url = "/api/analytics/entity-stats";

  // 1. Best for click events right before route change (non-blocking)
  if (navigator.sendBeacon) {
    const blob = new Blob([payload], { type: "application/json" });
    const queued = navigator.sendBeacon(url, blob);
    if (queued) return;
  }

  // 2. Fallback fetch with keepalive
  fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: payload,
    credentials: "include",
    keepalive: true,
  }).catch(() => {});
}