/**
 * Converts a string to a URL-friendly slug.
 * Example: "Hello World! 2026" -> "hello-world-2026"
 */
export function toSlug(text: string): string {
  if (!text) return "";

  return text
    .toString()
    .normalize("NFD") // 🎯 Separate accent characters
    .replace(/[\u0300-\u036f]/g, "") // 🎯 Remove accent characters
    .toLowerCase() // 🎯 Convert to lowercase
    .trim() // 🎯 Remove leading/trailing whitespace
    .replace(/\s+/g, "-") // 🎯 Replace spaces with hyphens
    .replace(/[^\w\-]+/g, "") // 🎯 Remove all non-word chars (except hyphens)
    .replace(/\-\-+/g, "-") // 🎯 Replace multiple hyphens with a single hyphen
    .replace(/^-+/, "") // 🎯 Remove leading hyphens
    .replace(/-+$/, ""); // 🎯 Remove trailing hyphens
}
