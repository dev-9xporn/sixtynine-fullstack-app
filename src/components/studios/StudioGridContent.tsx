"use client";

import { useMemo, useTransition } from "react";
import { useRouter } from "next/navigation";
import { PageHeader } from "../common/PageHeader";
import { StudioCard } from "../common/DirectoryCard";
import { CustomPagination } from "@/components/common/CustomPagination";
import { EmptyState } from "@/components/common/EmptyState";
import {
  CategoryRowScroller,
  CategoryItem,
} from "@/components/common/CategoryRowScroller";
import type { GridPaginatedStudiosResponse } from "@/types/studio.type";
import { cn } from "@/lib/utils";
import { MODEL_GRID_CLASS } from "@/constants/layout";

const ALPHABETS = [..."#ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("")];

interface StudioGridContentProps {
  initialData: GridPaginatedStudiosResponse;
  selectedLetter: string;
}

function buildCleanStudiosUrl(letter: string, page: number): string {
  const normLetter = (letter || "ALL").trim().toUpperCase() || "ALL";
  const safePage = Math.max(1, page);

  if (normLetter === "ALL") {
    return safePage === 1 ? "/studios" : `/studios/page/${safePage}`;
  }

  const searchParams = new URLSearchParams();
  searchParams.set("letter", normLetter);
  if (safePage > 1) searchParams.set("page", String(safePage));

  return `/studios?${searchParams.toString()}`;
}

export function StudioGridContent({
  initialData,
  selectedLetter,
}: StudioGridContentProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const studios = initialData.studios ?? [];

  const alphabetItems: CategoryItem[] = useMemo(() => {
    return [
      { id: "ALL", name: "All", slug: "ALL" },
      ...ALPHABETS.map((l) => ({ id: l, name: l, slug: l })),
    ];
  }, []);

  const navigateTo = (letter: string, page: number) => {
    const targetUrl = buildCleanStudiosUrl(letter, page);
    startTransition(() => {
      router.push(targetUrl);
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div
      className={cn(
        "space-y-6 transition-opacity duration-200",
        isPending && "pointer-events-none opacity-60",
      )}
    >
      <PageHeader
        title="All Studios"
        actions={
          <span className="text-xs text-muted-foreground">
            Filter alphabetically
          </span>
        }
      />

      <CategoryRowScroller
        categories={alphabetItems}
        selectedCategorySlug={selectedLetter}
        onSelectCategory={(letter) => navigateTo(letter, 1)}
      />

      {studios.length > 0 ? (
        <div className={cn(MODEL_GRID_CLASS)}>
          {studios.map((studio, index) => (
            <StudioCard
              key={studio.id || studio.slug}
              id={studio.id}
              name={studio.name}
              slug={studio.slug}
              logo={studio.logo || ""}
              videoCount={studio.videoCount}
              isFeatured={studio.isFeatured}
              isTrending={studio.isTrending}
              priority={index < 6}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          title="No studios found"
          description={
            selectedLetter !== "ALL"
              ? `We couldn't find any studios matching letter "${selectedLetter}".`
              : "No studios are available right now."
          }
          showAction
          actionLabel="Reset Filters"
          actionHref="/studios"
        />
      )}

      {studios.length > 0 && (
        <div className="pt-4">
          <CustomPagination
            currentPage={initialData.currentPage}
            totalPages={initialData.totalPages}
            totalItems={initialData.totalVideos}
            itemsPerPage={initialData.limit}
            onPageChange={(page) => navigateTo(selectedLetter, page)}
            maxVisiblePages={3}
          />
        </div>
      )}
    </div>
  );
}