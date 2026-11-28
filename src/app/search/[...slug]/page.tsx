import { redirect } from "next/navigation";

interface DynamicSearchProps {
  params: Promise<{ slug?: string[] }>;
}

/**
 * Catch-All Search Route (Server Component)
 * Normalizes dynamic path segments into a query parameter and redirects
 * to the canonical `/search` route.
 */
export default async function CatchAllSearchPage({
  params,
}: DynamicSearchProps) {
  const { slug } = await params;

  if (slug && slug.length > 0) {
    const query = slug
      .map((segment) => decodeURIComponent(segment).trim())
      .filter(Boolean)
      .join(" ");

    if (query) {
      redirect(`/search?q=${encodeURIComponent(query)}`);
    }
  }

  redirect("/search");
}
