"use client";

import { useEffect, useRef } from "react";
import {
  sendEntityEvent,
  type TrackableEntityType,
} from "@/utils/trackEntity";

interface EntityPageViewTrackerProps {
  targetType: TrackableEntityType;
  targetSlug: string;
}

/**
 * Tracks a single pageView analytics event per browser tab session
 * once the main thread becomes idle, preventing duplicate counts on refresh.
 */
export function EntityPageViewTracker({
  targetType,
  targetSlug,
}: EntityPageViewTrackerProps) {
  const firedRef = useRef(false);

  useEffect(() => {
    if (firedRef.current || !targetSlug) return;
    firedRef.current = true;

    const normalizedSlug = targetSlug.trim().toLowerCase();
    const storageKey = `xc_pv_${targetType}_${normalizedSlug}`;

    // Count only one pageView per browser tab session to prevent refresh spam
    if (sessionStorage.getItem(storageKey)) return;

    const firePageView = () => {
      sendEntityEvent(targetType, normalizedSlug, "pageView");
      sessionStorage.setItem(storageKey, "1");
    };

    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(firePageView, { timeout: 2500 });
      return () => window.cancelIdleCallback(id);
    } else {
      const timer = setTimeout(firePageView, 800);
      return () => clearTimeout(timer);
    }
  }, [targetType, targetSlug]);

  return null;
}