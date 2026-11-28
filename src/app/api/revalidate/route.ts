import { invalidateSlugCache } from "@/lib/slug-cache";
import crypto from "crypto";
import { revalidateTag, revalidatePath } from "next/cache";
import { NextResponse } from "next/server";

/**
 * Constant-time secret verification to prevent timing attacks
 * and block requests if `REVALIDATION_SECRET` is unconfigured.
 */
function isValidRevalidateSecret(providedSecret: string | null): boolean {
  const expectedSecret = process.env.REVALIDATION_SECRET;
  if (!expectedSecret || !providedSecret) return false;
  if (providedSecret.length !== expectedSecret.length) return false;

  return crypto.timingSafeEqual(
    Buffer.from(providedSecret),
    Buffer.from(expectedSecret),
  );
}

/**
 * On-demand cache and slug invalidation webhook endpoint.
 * Triggered by the admin backend after publishing, updating, or deleting content.
 */
export async function POST(request: Request) {
  const secret = request.headers.get("x-revalidate-secret");

  if (!isValidRevalidateSecret(secret)) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();

    const tags: string[] = Array.isArray(body.tags)
      ? body.tags
      : body.tag
        ? [body.tag]
        : [];
    const paths: string[] = Array.isArray(body.paths)
      ? body.paths
      : body.path
        ? [body.path]
        : [];

    for (const tag of tags) {
      revalidateTag(tag, "default");
    }

    for (const path of paths) {
      revalidatePath(path);
    }

    // Refresh in-memory slug validation buckets so newly published/deleted slugs take effect immediately
    invalidateSlugCache();

    return NextResponse.json({
      revalidated: true,
      tags,
      paths,
      now: Date.now(),
    });
  } catch (error) {
    console.error("Revalidation error:", error);
    return NextResponse.json(
      {
        message: "Error revalidating",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    );
  }
}
