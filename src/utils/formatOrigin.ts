import { toTitleCase } from "@/utils/formatString";

export interface ModelOriginInput {
  placeOfBirth?: string | null;
  countryOfBirth?: string | null;
  nationality?: string[] | string | null;
}

/**
 * Formats a performer's birthplace, country, and nationalities into a clean,
 * deduplicated string (e.g., `"Los Angeles, USA (American)"`).
 */
export function formatModelOrigin(model: ModelOriginInput): string {
  const place = model.placeOfBirth?.trim() || "";
  const country = model.countryOfBirth?.trim() || "";

  // 1. Deduplicate and format place and country of birth
  let location = "";
  if (place && country) {
    // Avoid repeating the country name if `placeOfBirth` already includes it
    if (place.toLowerCase().includes(country.toLowerCase())) {
      location = toTitleCase(place);
    } else {
      location = `${toTitleCase(place)}, ${toTitleCase(country)}`;
    }
  } else if (place || country) {
    location = toTitleCase(place || country);
  }

  // 2. Normalize and deduplicate nationalities against the resolved location
  const rawNationalities = Array.isArray(model.nationality)
    ? model.nationality
    : typeof model.nationality === "string"
      ? model.nationality.split(",")
      : [];

  const uniqueNationsMap = new Map<string, string>();
  for (const item of rawNationalities) {
    const cleaned = item?.trim();
    if (cleaned) {
      const lowerKey = cleaned.toLowerCase();
      // Exclude nationality entries already represented in the location string
      if (
        !location.toLowerCase().includes(lowerKey) &&
        !uniqueNationsMap.has(lowerKey)
      ) {
        uniqueNationsMap.set(lowerKey, toTitleCase(cleaned));
      }
    }
  }

  const nations = Array.from(uniqueNationsMap.values()).join(", ");

  // 3. Combine location and nationality cleanly for UI display
  if (location && nations) {
    return `${location} (${nations})`;
  }

  return location || nations || "";
}
