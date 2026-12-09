  import type { Metadata } from "next";
  import { PageWrapper } from "@/components/common/PageWrapper";
  import { HistoryPageClient } from "@/components/interactions/HistoryPageClient";
  import { SITE_CONFIG } from "@/constants/siteConfig";
  import { constructMetadata } from "@/utils/seo";

  // Generate metadata for the private Watch History page (excluded from search engine indexing)
  export const metadata: Metadata = constructMetadata({
    title: `Watch History | ${SITE_CONFIG.name}`,
    description: "View and manage your recently watched videos.",
    path: "/history",
    noIndex: true,
  });

  // Server shell rendering the client-side local watch history manager
  export default function WatchHistoryPage() {
    return (
      <PageWrapper className="pt-4">
        <HistoryPageClient />
      </PageWrapper>
    );
  }
