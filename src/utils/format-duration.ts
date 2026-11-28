/**
 * Converts a duration in seconds into `HH:MM:SS` or `MM:SS` format.
 *
 * @example
 * formatDuration(19)   // "00:19"
 * formatDuration(3661) // "01:01:01"
 */
export function formatDuration(
  seconds: number | null | undefined,
): string | null {
  if (typeof seconds !== "number" || isNaN(seconds) || seconds <= 0) {
    return null;
  }

  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);

  const pad = (num: number) => String(num).padStart(2, "0");

  if (hrs > 0) {
    return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  }

  return `${pad(mins)}:${pad(secs)}`;
}
