export function getStorageFileUrl(
  fileKey: string | null | undefined,
  enabled: boolean = true,
): string | null {
  // Return the raw input (or null) if URL processing is explicitly disabled
  if (!enabled) return fileKey || null;

  // Validate that fileKey is a non-empty string
  if (!fileKey || typeof fileKey !== "string") return null;

  const trimmedKey = fileKey.trim();
  if (!trimmedKey) return null;

  // Security Check: Block dangerous local file system protocols (file://)
  if (trimmedKey.startsWith("file://")) {
    console.warn(
      "⚠️ [SECURITY] Blocked local file:/// path execution:",
      trimmedKey,
    );
    return null;
  }

  // If already a valid absolute HTTP or HTTPS URL, return as-is
  if (trimmedKey.startsWith("http://") || trimmedKey.startsWith("https://")) {
    return trimmedKey;
  }

  // Retrieve public storage domain from environment variables
  const publicDomain = process.env.NEXT_PUBLIC_STORAGE_DOMAIN;

  // If public domain is not defined in env, return clean relative path as fallback
  if (!publicDomain) {
    return `/${trimmedKey.replace(/^\//, "")}`;
  }

  // Construct and return full CDN / Storage URL
  return `${publicDomain.replace(/\/$/, "")}/${trimmedKey.replace(/^\//, "")}`;
}
