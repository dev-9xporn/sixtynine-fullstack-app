import { invalidateSlugCache } from "@/lib/slug-cache";
import { CACHE_TAGS } from "@/constants/cacheTags";
import crypto from "crypto";
import { revalidateTag, revalidatePath } from "next/cache";
import { NextResponse } from "next/server";

type RevalidateEntity = "video" | "model" | "studio" | "category" | "all";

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
 * Automatically maps a simple entity event (video, model, studio, category, all)
 * into the exact Next.js cache tags and paths that need invalidation.
 */
function resolveEntityTargets(entity?: RevalidateEntity, slug?: string) {
  const tags = new Set<string>();
  const paths = new Set<string>();
  const cleanSlug = slug?.trim().toLowerCase();

  switch (entity) {
    case "video":
      tags.add(CACHE_TAGS.VIDEOS);
      tags.add(CACHE_TAGS.VIDEO_DETAILS);
      tags.add(CACHE_TAGS.CATEGORIES); // Video counts per category change
      tags.add(CACHE_TAGS.MODELS); // Model video counts / latest scenes
      tags.add(CACHE_TAGS.STUDIOS); // Studio video counts / latest scenes
      paths.add("/");
      paths.add("/most-viewed");
      if (cleanSlug) {
        tags.add(CACHE_TAGS.videoWatch(cleanSlug));
        paths.add(`/watch/${cleanSlug}`);
      }
      break;

    case "model":
      tags.add(CACHE_TAGS.MODELS);
      tags.add(CACHE_TAGS.VIDEOS);
      paths.add("/models");
      if (cleanSlug) {
        tags.add(CACHE_TAGS.modelProfile(cleanSlug));
        tags.add(CACHE_TAGS.person(cleanSlug));
        paths.add(`/models/${cleanSlug}`);
      }
      break;

    case "studio":
      tags.add(CACHE_TAGS.STUDIOS);
      tags.add(CACHE_TAGS.VIDEOS);
      paths.add("/studios");
      if (cleanSlug) {
        tags.add(CACHE_TAGS.studioProfile(cleanSlug));
        tags.add(CACHE_TAGS.playlist(cleanSlug));
        paths.add(`/studios/${cleanSlug}`);
      }
      break;

    case "category":
      tags.add(CACHE_TAGS.CATEGORIES);
      tags.add(CACHE_TAGS.VIDEOS);
      paths.add("/");
      paths.add("/categories");
      if (cleanSlug) {
        tags.add(CACHE_TAGS.category(cleanSlug));
        paths.add(`/videos/category/${cleanSlug}`);
      }
      break;

    case "all":
      tags.add(CACHE_TAGS.VIDEOS);
      tags.add(CACHE_TAGS.VIDEO_DETAILS);
      tags.add(CACHE_TAGS.CATEGORIES);
      tags.add(CACHE_TAGS.MODELS);
      tags.add(CACHE_TAGS.STUDIOS);
      paths.add("/");
      paths.add("/most-viewed");
      paths.add("/categories");
      paths.add("/models");
      paths.add("/studios");
      break;
  }

  return { tags, paths };
}

export async function POST(request: Request) {
  const secret = request.headers.get("x-revalidate-secret");

  if (!isValidRevalidateSecret(secret)) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();

    // 1. Resolve targets from simple `{ entity, slug }` payload
    const { tags, paths } = resolveEntityTargets(body.entity, body.slug);

    // 2. Also support explicit `tags` / `paths` if manually passed
    const manualTags: string[] = Array.isArray(body.tags)
      ? body.tags
      : body.tag
        ? [body.tag]
        : [];
    const manualPaths: string[] = Array.isArray(body.paths)
      ? body.paths
      : body.path
        ? [body.path]
        : [];

    for (const t of manualTags) tags.add(t);
    for (const p of manualPaths) paths.add(p);

    // 3. Invalidate all resolved tags and paths
    for (const tag of tags) {
      revalidateTag(tag, "default");
    }

    for (const path of paths) {
      revalidatePath(path);
    }

    // Refresh in-memory slug validation buckets immediately
    invalidateSlugCache();

    return NextResponse.json({
      revalidated: true,
      entity: body.entity || "manual",
      slug: body.slug || null,
      tags: Array.from(tags),
      paths: Array.from(paths),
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
