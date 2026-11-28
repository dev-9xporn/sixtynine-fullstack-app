/**
 * Standard responsive grid layout for 16:9 Video Cards across actual UI and Skeletons.
 */
export const VIDEO_GRID_LAYOUT = {
  // Video Card Grid Columns: 1 col on mobile, 2 on sm, 3 on lg/xl, 4 on 2xl
  gridCols:
    "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 2xl:grid-cols-4",

  // Responsive Spacing / Gap
  gap: "gap-1 sm:gap-2",
} as const;

// Helper to get combined className using cn/tailwind-merge
export const VIDEO_GRID_CLASS = `${VIDEO_GRID_LAYOUT.gridCols} ${VIDEO_GRID_LAYOUT.gap}`;

// className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 2xl:grid-cols-4 gap-1 sm:gap-2"

/**
 * 🎯 Standard responsive grid layout for 2:3 Poster/Model Cards
 */
export const MODEL_GRID_LAYOUT = {
  gridCols:
    "grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 2xl:grid-cols-6",
  gap: "gap-3 sm:gap-4",
} as const;

export const MODEL_GRID_CLASS = `${MODEL_GRID_LAYOUT.gridCols} ${MODEL_GRID_LAYOUT.gap}`;
