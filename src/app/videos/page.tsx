  import { permanentRedirect } from "next/navigation";

  /**
   * Redirects `/videos` directly to the canonical homepage (`/`)
   * using a 308 Permanent Redirect for clean SEO and ISR compatibility.
   */
  export default function VideosIndexPage() {
    permanentRedirect("/");
  }
