import { redirect } from "next/navigation";

/**
 * Redirects the base `/videos` index route to the homepage.
 */
export default function VideosIndexPage() {
  redirect("/");
}
