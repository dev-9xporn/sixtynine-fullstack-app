"use client";

import { useMemo, useTransition } from "react";
import { useRouter } from "next/navigation";
import { PageHeader } from "../common/PageHeader";
import { Button } from "../ui/button";
import { ModelCard } from "../common/DirectoryCard";
import { CustomPagination } from "@/components/common/CustomPagination";
import { EmptyState } from "@/components/common/EmptyState";
import {
  CategoryRowScroller,
  CategoryItem,
} from "@/components/common/CategoryRowScroller";
import type { GridPaginatedModelsResponse } from "@/types/model.types";
import { cn } from "@/lib/utils";
import { MODEL_GRID_CLASS } from "@/constants/layout";

const ALPHABETS = [..."#ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("")];

interface ModelsGridContentProps {
  initialData: GridPaginatedModelsResponse;
  selectedLetter: string;
  selectedGender: string;
}

function buildCleanModelsUrl(
  gender: string,
  letter: string,
  page: number,
): string {
  const normGender = (gender || "all").trim().toLowerCase() || "all";
  const normLetter = (letter || "ALL").trim().toUpperCase() || "ALL";
  const safePage = Math.max(1, page);

  if (normGender === "all" && normLetter === "ALL") {
    return safePage === 1 ? "/models" : `/models/page/${safePage}`;
  }

  const searchParams = new URLSearchParams();
  if (normGender !== "all") searchParams.set("gender", normGender);
  if (normLetter !== "ALL") searchParams.set("letter", normLetter);
  if (safePage > 1) searchParams.set("page", String(safePage));

  const query = searchParams.toString();
  return query ? `/models?${query}` : "/models";
}

export function ModelsGridContent({
  initialData,
  selectedLetter,
  selectedGender,
}: ModelsGridContentProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const models = initialData.models ?? [];
  const activeGender = (selectedGender || "all").trim().toLowerCase() || "all";
  const isAllGender = activeGender === "all";

  const alphabetItems: CategoryItem[] = useMemo(() => {
    return [
      { id: "ALL", name: "All", slug: "ALL" },
      ...ALPHABETS.map((l) => ({ id: l, name: l, slug: l })),
    ];
  }, []);

  const navigateTo = (gender: string, letter: string, page: number) => {
    const targetUrl = buildCleanModelsUrl(gender, letter, page);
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
        title="Popular Models"
        actions={
          <div
            role="group"
            aria-label="Filter models by gender"
            className="flex items-center gap-2"
          >
            <Button
              type="button"
              size="sm"
              aria-pressed={isAllGender}
              variant={isAllGender ? "default" : "outline"}
              onClick={() => navigateTo("all", selectedLetter, 1)}
              className="h-8 cursor-pointer px-3 text-xs font-semibold"
            >
              All
            </Button>
            <Button
              type="button"
              size="sm"
              aria-pressed={activeGender === "male"}
              variant={activeGender === "male" ? "default" : "outline"}
              onClick={() => navigateTo("male", selectedLetter, 1)}
              className="h-8 cursor-pointer px-3 text-xs font-semibold"
            >
              Male
            </Button>
            <Button
              type="button"
              size="sm"
              aria-pressed={activeGender === "female"}
              variant={activeGender === "female" ? "default" : "outline"}
              onClick={() => navigateTo("female", selectedLetter, 1)}
              className="h-8 cursor-pointer px-3 text-xs font-semibold"
            >
              Female
            </Button>
          </div>
        }
      />

      <CategoryRowScroller
        categories={alphabetItems}
        selectedCategorySlug={selectedLetter}
        onSelectCategory={(letter) => navigateTo(activeGender, letter, 1)}
      />

      {models.length > 0 ? (
        <div className={cn(MODEL_GRID_CLASS)}>
          {models.map((model, index) => (
            <ModelCard
              key={model.id || model.slug}
              id={model.id}
              name={model.name}
              slug={model.slug}
              avatar={model.avatar || ""}
              videoCount={model.videoCount}
              isFeatured={model.isFeatured}
              isTrending={model.isTrending}
              aspectRatio="profile"
              priority={index < 6}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          title="No models found"
          description={
            selectedLetter !== "ALL"
              ? `We couldn't find any models matching letter "${selectedLetter}".`
              : "No models are available right now."
          }
          showAction
          actionLabel="Reset Filters"
          actionHref="/models"
        />
      )}

      {models.length > 0 && (
        <div className="pt-4">
          <CustomPagination
            currentPage={initialData.currentPage}
            totalPages={initialData.totalPages}
            totalItems={initialData.totalVideos}
            itemsPerPage={initialData.limit}
            onPageChange={(page) =>
              navigateTo(activeGender, selectedLetter, page)
            }
            maxVisiblePages={3}
          />
        </div>
      )}
    </div>
  );
}