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
  totalPages?: number; // Optional when totalItems is provided
  totalItems?: number; // Total number of items available
  itemsPerPage?: number; // Number of items per page (default: 12)
  onPageChange: (page: number) => void;
  maxVisiblePages?: number; // Desktop middle window size (default: 5)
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

/**
 * Responsive pagination component with real crawlable query URLs,
 * sliding neighbor window (3 on mobile, 5 on desktop), and edge ellipsis truncation.
 */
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

  // Track small viewports (< 640px) to use a tight 3-page neighbor window
  useEffect(() => {
    const mediaQuery = window.matchMedia("(max-width: 639px)");
    const updateViewport = () => setIsCompactViewport(mediaQuery.matches);

    updateViewport();
    mediaQuery.addEventListener("change", updateViewport);
    return () => mediaQuery.removeEventListener("change", updateViewport);
  }, []);

  // Calculate totalPages automatically when totalItems and itemsPerPage are provided
  const totalPages = resolveTotalPages({
    totalPages: propTotalPages,
    totalItems,
    itemsPerPage,
  });

  // Hide pagination entirely when there is 1 or fewer pages
  if (totalPages <= 1) return null;

  const safeCurrentPage = Math.min(Math.max(1, currentPage), totalPages);
  const windowSize = isCompactViewport
    ? Math.min(maxVisiblePages, 3)
    : maxVisiblePages;

  // Build real URL hrefs so crawlers and middle-click users get valid page links instead of "#"
  const buildPageHref = (targetPage: number): string => {
    const params = new URLSearchParams(searchParams.toString());
    if (targetPage <= 1) {
      params.delete("page");
    } else {
      params.set("page", String(targetPage));
    }
    const query = params.toString();
    return query ? `${pathname}?${query}` : pathname;
  };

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

            // 1. Render first page and leading ellipsis when window starts after page 2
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

            // 2. Render active sliding window pages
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

            // 3. Render trailing ellipsis and last page when window ends before totalPages - 1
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
