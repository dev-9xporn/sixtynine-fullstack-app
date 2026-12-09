"use client";

import { Suspense, useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { cn } from "@/lib/utils";

interface CustomPaginationProps {
  currentPage: number;
  totalPages?: number;
  totalItems?: number;
  itemsPerPage?: number;
  onPageChange: (page: number) => void;
  maxVisiblePages?: number;
}

const LINK_SIZE_CLASS =
  "h-8 min-w-8 px-2 text-xs sm:h-9 sm:min-w-9 sm:px-2.5 sm:text-sm";

function resolveTotalPages({
  totalPages,
  totalItems,
  itemsPerPage = 12,
}: Pick<
  CustomPaginationProps,
  "totalPages" | "totalItems" | "itemsPerPage"
>): number {
  if (totalPages !== undefined) return totalPages;
  if (totalItems !== undefined) {
    return Math.ceil(totalItems / Math.max(1, itemsPerPage));
  }
  return 1;
}

/**
 * Extracts the active page number directly from `/page/[n]` in the pathname
 * so the active button updates immediately on route change even before props settle.
 */
function resolveActivePageFromPath(
  pathname: string,
  searchParams: URLSearchParams,
  fallbackPage: number,
): number {
  const pathMatch = pathname.match(/\/page\/(\d+)(?:\/)?$/);
  if (pathMatch) {
    const parsed = Number.parseInt(pathMatch[1], 10);
    if (Number.isFinite(parsed) && parsed >= 1) return parsed;
  }

  const queryPage = searchParams.get("page");
  if (queryPage) {
    const parsed = Number.parseInt(queryPage, 10);
    if (Number.isFinite(parsed) && parsed >= 1) return parsed;
  }

  return fallbackPage;
}

/**
 * Builds clean SEO-friendly pagination URLs matching the app's path-based routes,
 * falling back to `?page=N` only for query-driven pages like `/search`.
 */
function buildCleanPaginationHref(
  pathname: string,
  searchParams: URLSearchParams,
  targetPage: number,
): string {
  // Query-based pages (e.g. /search?q=hd&page=2)
  if (pathname === "/search") {
    const params = new URLSearchParams(searchParams.toString());
    if (targetPage <= 1) {
      params.delete("page");
    } else {
      params.set("page", String(targetPage));
    }
    const query = params.toString();
    return query ? `${pathname}?${query}` : pathname;
  }

  // Strip trailing `/page/[n]` to get the canonical base path
  const basePath = pathname.replace(/\/page\/\d+(?:\/)?$/, "") || "/";

  // Home or Latest videos feed (`/` <-> `/videos/latest/page/[n]`)
  if (basePath === "/" || basePath === "/videos/latest") {
    return targetPage <= 1 ? "/" : `/videos/latest/page/${targetPage}`;
  }

  // Most Viewed (` /most-viewed` <-> `/videos/most-viewed/page/[n]`)
  if (basePath === "/most-viewed" || basePath === "/videos/most-viewed") {
    return targetPage <= 1
      ? "/most-viewed"
      : `/videos/most-viewed/page/${targetPage}`;
  }

  // All other clean directory/archive routes (`/models`, `/studios`, `/models/[slug]`, `/videos/category/[slug]`, `/videos/[sort]`)
  const cleanBase = basePath.replace(/\/+$/, "");
  return targetPage <= 1 ? cleanBase : `${cleanBase}/page/${targetPage}`;
}

function PaginationFallback({
  currentPage,
  totalPages: propTotalPages,
  totalItems,
  itemsPerPage = 12,
}: Pick<
  CustomPaginationProps,
  "currentPage" | "totalPages" | "totalItems" | "itemsPerPage"
>) {
  const totalPages = resolveTotalPages({
    totalPages: propTotalPages,
    totalItems,
    itemsPerPage,
  });

  if (totalPages <= 1) return null;

  const safeCurrentPage = Math.min(Math.max(1, currentPage), totalPages);

  return (
    <div className="w-full max-w-full overflow-x-auto pt-4 sm:pt-6">
      <div className="mx-auto flex h-8 w-max items-center gap-1 px-2 text-xs text-muted-foreground sm:h-9 sm:text-sm">
        <span>
          Page {safeCurrentPage} of {totalPages}
        </span>
      </div>
    </div>
  );
}

function CustomPaginationContent({
  currentPage,
  totalPages: propTotalPages,
  totalItems,
  itemsPerPage = 12,
  onPageChange,
  maxVisiblePages = 5,
}: CustomPaginationProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isCompactViewport, setIsCompactViewport] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(max-width: 639px)");
    const updateViewport = () => setIsCompactViewport(mediaQuery.matches);

    updateViewport();
    mediaQuery.addEventListener("change", updateViewport);
    return () => mediaQuery.removeEventListener("change", updateViewport);
  }, []);

  const totalPages = resolveTotalPages({
    totalPages: propTotalPages,
    totalItems,
    itemsPerPage,
  });

  if (totalPages <= 1) return null;

  const detectedPage = resolveActivePageFromPath(
    pathname,
    searchParams,
    currentPage,
  );
  const safeCurrentPage = Math.min(Math.max(1, detectedPage), totalPages);
  const windowSize = isCompactViewport
    ? Math.min(maxVisiblePages, 3)
    : maxVisiblePages;

  const buildPageHref = (targetPage: number): string =>
    buildCleanPaginationHref(pathname, searchParams, targetPage);

  return (
    <div className="w-full max-w-full overflow-x-auto pt-4 sm:pt-6">
      <Pagination className="mx-auto w-max max-w-full">
        <PaginationContent className="gap-0.5 sm:gap-1">
          {/* Previous Page Button */}
          <PaginationItem>
            <PaginationPrevious
              href={buildPageHref(Math.max(1, safeCurrentPage - 1))}
              aria-disabled={safeCurrentPage === 1}
              tabIndex={safeCurrentPage === 1 ? -1 : undefined}
              onClick={(e) => {
                e.preventDefault();
                if (safeCurrentPage > 1) onPageChange(safeCurrentPage - 1);
              }}
              className={cn(
                "h-8 px-2 text-xs sm:h-9 sm:px-2.5 sm:text-sm",
                safeCurrentPage === 1
                  ? "pointer-events-none opacity-50"
                  : "cursor-pointer",
              )}
            />
          </PaginationItem>

          {/* Dynamic Sliding Window & Ellipsis Generation */}
          {(() => {
            const pages = [];

            const halfWindow = Math.floor(windowSize / 2);
            let startPage = Math.max(1, safeCurrentPage - halfWindow);
            const endPage = Math.min(totalPages, startPage + windowSize - 1);

            if (endPage - startPage + 1 < windowSize) {
              startPage = Math.max(1, endPage - windowSize + 1);
            }

            if (startPage > 1) {
              pages.push(
                <PaginationItem key={1}>
                  <PaginationLink
                    href={buildPageHref(1)}
                    isActive={safeCurrentPage === 1}
                    onClick={(e) => {
                      e.preventDefault();
                      onPageChange(1);
                    }}
                    className={cn("cursor-pointer", LINK_SIZE_CLASS)}
                  >
                    1
                  </PaginationLink>
                </PaginationItem>,
              );

              if (startPage > 2) {
                pages.push(
                  <PaginationItem key="start-ellipsis">
                    <span className="px-1 text-xs text-muted-foreground sm:px-2 sm:text-sm">
                      ...
                    </span>
                  </PaginationItem>,
                );
              }
            }

            for (let i = startPage; i <= endPage; i++) {
              pages.push(
                <PaginationItem key={i}>
                  <PaginationLink
                    href={buildPageHref(i)}
                    isActive={safeCurrentPage === i}
                    onClick={(e) => {
                      e.preventDefault();
                      onPageChange(i);
                    }}
                    className={cn("cursor-pointer", LINK_SIZE_CLASS)}
                  >
                    {i}
                  </PaginationLink>
                </PaginationItem>,
              );
            }

            if (endPage < totalPages) {
              if (endPage < totalPages - 1) {
                pages.push(
                  <PaginationItem key="end-ellipsis">
                    <span className="px-1 text-xs text-muted-foreground sm:px-2 sm:text-sm">
                      ...
                    </span>
                  </PaginationItem>,
                );
              }

              pages.push(
                <PaginationItem key={totalPages}>
                  <PaginationLink
                    href={buildPageHref(totalPages)}
                    isActive={safeCurrentPage === totalPages}
                    onClick={(e) => {
                      e.preventDefault();
                      onPageChange(totalPages);
                    }}
                    className={cn("cursor-pointer", LINK_SIZE_CLASS)}
                  >
                    {totalPages}
                  </PaginationLink>
                </PaginationItem>,
              );
            }

            return pages;
          })()}

          {/* Next Page Button */}
          <PaginationItem>
            <PaginationNext
              href={buildPageHref(Math.min(totalPages, safeCurrentPage + 1))}
              aria-disabled={safeCurrentPage === totalPages}
              tabIndex={safeCurrentPage === totalPages ? -1 : undefined}
              onClick={(e) => {
                e.preventDefault();
                if (safeCurrentPage < totalPages) {
                  onPageChange(safeCurrentPage + 1);
                }
              }}
              className={cn(
                "h-8 px-2 text-xs sm:h-9 sm:px-2.5 sm:text-sm",
                safeCurrentPage === totalPages
                  ? "pointer-events-none opacity-50"
                  : "cursor-pointer",
              )}
            />
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    </div>
  );
}

export function CustomPagination(props: CustomPaginationProps) {
  return (
    <Suspense
      fallback={
        <PaginationFallback
          currentPage={props.currentPage}
          totalPages={props.totalPages}
          totalItems={props.totalItems}
          itemsPerPage={props.itemsPerPage}
        />
      }
    >
      <CustomPaginationContent {...props} />
    </Suspense>
  );
}