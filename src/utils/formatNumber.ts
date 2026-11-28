/**
 * Formats large numbers into compact lowercase suffixes (`k`, `m`, `b`)
 * for view counters, like counts, and video totals.
 */
export function formatCompactNumber(value: string | number): string {
  if (value === undefined || value === null) return "0";

  const numericValue = typeof value === "string" ? parseFloat(value) : value;

  if (isNaN(numericValue)) return value.toString();

  if (numericValue >= 1_000_000_000) {
    const formatted = numericValue / 1_000_000_000;
    return `${formatted % 1 === 0 ? formatted.toFixed(0) : formatted.toFixed(1)}b`;
  }
  if (numericValue >= 1_000_000) {
    const formatted = numericValue / 1_000_000;
    return `${formatted % 1 === 0 ? formatted.toFixed(0) : formatted.toFixed(1)}m`;
  }
  if (numericValue >= 1_000) {
    const formatted = numericValue / 1_000;
    return `${formatted % 1 === 0 ? formatted.toFixed(0) : formatted.toFixed(1)}k`;
  }
  return numericValue.toString();
}
