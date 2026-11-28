"use client";

import { useEffect, useRef } from "react";

const SESSION_SYNC_FLAG = "xc_session_synced";

/**
 * Initializes and synchronizes the visitor analytics session in the background
 * once initial page rendering and media thumbnails settle.
 */
export function VisitorTracker() {
  const hasCalledRef = useRef(false);

  useEffect(() => {
    if (hasCalledRef.current) return;
    hasCalledRef.current = true;

    if (sessionStorage.getItem(SESSION_SYNC_FLAG)) return;

    const syncSession = () => {
      fetch("/api/visitor/session", {
        method: "POST",
        credentials: "include",
        keepalive: true,
        priority: "low",
      })
        .then((res) => {
          if (res.ok) {
            sessionStorage.setItem(SESSION_SYNC_FLAG, "1");
          }
        })
        .catch(() => {});
    };

    // Defer background session sync until the browser main thread is idle
    if ("requestIdleCallback" in window) {
      const idleId = window.requestIdleCallback(syncSession, { timeout: 3000 });
      return () => window.cancelIdleCallback(idleId);
    } else {
      const timerId = setTimeout(syncSession, 1000);
      return () => clearTimeout(timerId);
    }
  }, []);

  return null;
}