"use client";

import { useEffect } from "react";
import { useInteractionStore } from "@/store/useInteractionStore";

/**
 * Hydrates persisted client interaction state (likes and watchlist)
 * on initial root layout mount without rendering any DOM output.
 */
export function InteractionHydrator() {
  const hydrateInteractions = useInteractionStore(
    (state) => state.hydrateInteractions,
  );

  useEffect(() => {
    hydrateInteractions();
  }, [hydrateInteractions]);

  return null;
}