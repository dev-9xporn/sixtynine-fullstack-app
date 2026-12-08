"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

/**
 * Lightweight video summary persisted in the client watchlist store
 * so saved items render immediately without extra detail fetches.
 */
export interface WatchlistVideoItem {
  id: string;
  title: string;
  slug: string;
  thumbnailUrl?: string | null;
  duration?: string;
  durationSeconds?: number;
  quality?: string;
  views?: number;
  likes?: number;
  studios?: Array<{ id?: string; _id?: string; name: string; slug?: string }>;
  models?: Array<{ id?: string; _id?: string; name: string; slug?: string }>;
  watchlistedAt?: string | Date | null;
}

interface InteractionState {
  /** Tracks whether initial server interaction state has been synced during this session */
  isHydrated: boolean;
  /** List of liked video IDs */
  likedIds: string[];
  /** Session-only authoritative like counts for videos toggled during this session */
  likeCountOverrides: Record<string, number>;
  /** List of bookmarked/watchlisted video IDs */
  watchlistedIds: string[];
  /** Full metadata snapshots for watchlisted videos */
  watchlistItems: WatchlistVideoItem[];

  /** Fetches authoritative likes and watchlist items from `/api/interactions` once per session */
  hydrateInteractions: () => Promise<void>;
  /** Optimistically toggles like status for a video and syncs exact count across views */
  toggleLike: (mediaId: string, currentCount?: number) => Promise<boolean>;
  /** Optimistically adds or removes a video from the watchlist with automatic rollback */
  toggleWatchlist: (
    mediaId: string,
    itemData?: WatchlistVideoItem,
  ) => Promise<boolean>;
  /** Removes a specific video from the watchlist (used on the Watchlist management page) */
  removeFromWatchlist: (mediaId: string) => Promise<void>;
}

/**
 * Persistent client-side store for user video interactions (likes & watchlist).
 * Backed by `localStorage` (`xc_interactions_cache`) for instant UI hydration
 * and synchronized with backend visitor session endpoints via optimistic updates.
 */
export const useInteractionStore = create<InteractionState>()(
  persist(
    (set, get) => ({
      isHydrated: false,
      likedIds: [],
      likeCountOverrides: {},
      watchlistedIds: [],
      watchlistItems: [],

      hydrateInteractions: async () => {
        if (get().isHydrated) return;
        try {
          const res = await fetch("/api/interactions", { cache: "no-store" });
          if (!res.ok) return;

          const json = await res.json();
          if (json.success && json.data) {
            set({
              isHydrated: true,
              likedIds: json.data.likedIds || [],
              watchlistedIds: json.data.watchlistedIds || [],
              watchlistItems: json.data.watchlistItems || [],
            });
          }
        } catch (error) {
          console.error("[InteractionStore] Failed to hydrate:", error);
        }
      },

      toggleLike: async (mediaId: string, currentCount?: number) => {
        const { likedIds, likeCountOverrides } = get();
        const currentlyLiked = likedIds.includes(mediaId);
        const nextAction = currentlyLiked ? "unlike" : "like";

        const nextOverrides = { ...likeCountOverrides };
        if (typeof currentCount === "number" && Number.isFinite(currentCount)) {
          nextOverrides[mediaId] = currentlyLiked
            ? Math.max(0, currentCount - 1)
            : currentCount + 1;
        }

        // Apply optimistic state and exact count override immediately
        set({
          likedIds: currentlyLiked
            ? likedIds.filter((id) => id !== mediaId)
            : [mediaId, ...likedIds.filter((id) => id !== mediaId)],
          likeCountOverrides: nextOverrides,
        });

        try {
          const res = await fetch(
            `/api/interactions/${encodeURIComponent(mediaId)}/like`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ action: nextAction }),
            },
          );
          const data = await res.json();
          if (!res.ok || !data.success) throw new Error("Like API failed");

          return !currentlyLiked;
        } catch {
          // Revert to pre-optimistic snapshot on network or server error
          set({ likedIds, likeCountOverrides });
          return currentlyLiked;
        }
      },

      toggleWatchlist: async (
        mediaId: string,
        itemData?: WatchlistVideoItem,
      ) => {
        const { watchlistedIds, watchlistItems } = get();
        const currentlyBookmarked = watchlistedIds.includes(mediaId);
        const nextAction = currentlyBookmarked ? "remove" : "add";

        const nextIds = currentlyBookmarked
          ? watchlistedIds.filter((id) => id !== mediaId)
          : [mediaId, ...watchlistedIds.filter((id) => id !== mediaId)];

        const nextItems = currentlyBookmarked
          ? watchlistItems.filter((item) => item.id !== mediaId)
          : itemData
            ? [
                { ...itemData, watchlistedAt: new Date().toISOString() },
                ...watchlistItems.filter((item) => item.id !== mediaId),
              ]
            : watchlistItems;

        // Apply optimistic state update immediately
        set({
          watchlistedIds: nextIds,
          watchlistItems: nextItems,
        });

        try {
          const res = await fetch(
            `/api/interactions/${encodeURIComponent(mediaId)}/watchlist`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ action: nextAction }),
            },
          );
          const data = await res.json();
          if (!res.ok || !data.success) {
            throw new Error("Watchlist API failed");
          }

          // Backfill full item metadata from server when toggled without inline itemData
          if (!currentlyBookmarked && !itemData) {
            const refreshRes = await fetch("/api/interactions", {
              cache: "no-store",
            });
            if (refreshRes.ok) {
              const refreshJson = await refreshRes.json();
              if (refreshJson.success && refreshJson.data) {
                set({ watchlistItems: refreshJson.data.watchlistItems || [] });
              }
            }
          }

          return !currentlyBookmarked;
        } catch {
          // Revert to pre-optimistic snapshot on failure
          set({ watchlistedIds, watchlistItems });
          return currentlyBookmarked;
        }
      },

      removeFromWatchlist: async (mediaId: string) => {
        const { watchlistedIds, watchlistItems } = get();
        if (!watchlistedIds.includes(mediaId)) return;

        // Apply optimistic removal immediately
        set({
          watchlistedIds: watchlistedIds.filter((id) => id !== mediaId),
          watchlistItems: watchlistItems.filter((item) => item.id !== mediaId),
        });

        try {
          const res = await fetch(
            `/api/interactions/${encodeURIComponent(mediaId)}/watchlist`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ action: "remove" }),
            },
          );
          const data = await res.json();
          if (!res.ok || !data.success) {
            throw new Error("Remove watchlist API failed");
          }
        } catch {
          // Restore previous watchlist state if the API request fails
          set({ watchlistedIds, watchlistItems });
        }
      },
    }),
    {
      name: "xc_interactions_cache",
      // Persist user interaction lists only; keep session `isHydrated` and `likeCountOverrides` transient
      partialize: (state) => ({
        likedIds: state.likedIds,
        watchlistedIds: state.watchlistedIds,
        watchlistItems: state.watchlistItems,
      }),
    },
  ),
);