type DateInput = string | Date | null | undefined;

interface FormatDateOptions {
  includeTime?: boolean;
  formatStyle?: "short" | "long" | "medium" | "numeric";
}

/**
 * Safely formats ISO strings or `Date` instances into human-readable `en-US` dates.
 * Returns `null` when given empty or invalid date inputs.
 */
export function formatDate(
  dateInput: DateInput,
  options: FormatDateOptions = {},
): string | null {
  if (!dateInput) return null;

  const date = new Date(dateInput);

  // Return null for invalid date values
  if (isNaN(date.getTime())) return null;

  const { includeTime = false, formatStyle = "short" } = options;

  const dateOptions: Intl.DateTimeFormatOptions = {
    month: formatStyle === "long" ? "long" : "short",
    day: "numeric",
    year: "numeric",
  };

  if (includeTime) {
    dateOptions.hour = "2-digit";
    dateOptions.minute = "2-digit";
  }

  return date.toLocaleDateString("en-US", dateOptions);
}
