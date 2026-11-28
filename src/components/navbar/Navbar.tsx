"use client";

import { useState } from "react";
import { Search, X } from "lucide-react";
import { SearchInput } from "./search-input";
import { AppSidebar } from "./app-sidebar";
import { ThemeToggle } from "./theme-toggle";
import { NavbarLogo } from "./NavbarLogo";
import { WatchlistDrawer } from "@/components/interactions/WatchlistDrawer";

/**
 * Sticky top navigation bar housing the sidebar trigger, brand logo,
 * responsive desktop/mobile search input, watchlist drawer, and theme switcher.
 */
export default function Navbar() {
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);

  return (
    <header
      aria-label="Site header"
      className="fixed top-0 right-0 left-0 z-50 flex h-16 w-full items-center justify-between border-b border-navbar-border bg-navbar-bg/95 px-3 backdrop-blur-md sm:px-4 lg:px-6"
    >
      {/* Mobile Search Overlay Bar */}
      {isMobileSearchOpen ? (
        <div className="flex w-full items-center gap-2 transition-all sm:hidden">
          <SearchInput
            autoFocus
            onSelect={() => setIsMobileSearchOpen(false)}
          />

          <button
            type="button"
            onClick={() => setIsMobileSearchOpen(false)}
            className="shrink-0 cursor-pointer rounded-lg p-2 text-zinc-600 transition-colors hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-white"
            aria-label="Close search"
          >
            <X aria-hidden="true" className="h-5 w-5" />
          </button>
        </div>
      ) : (
        /* Default Desktop & Mobile Header Layout */
        <>
          {/* Left Section: Sidebar, Logo & Mobile Search Trigger */}
          <div className="flex items-center gap-2 sm:gap-3">
            <AppSidebar />
            <NavbarLogo />

            <button
              type="button"
              onClick={() => setIsMobileSearchOpen(true)}
              className="ml-1 inline-flex shrink-0 cursor-pointer items-center justify-center rounded-xl p-2 text-zinc-700 transition-colors hover:bg-zinc-200/70 hover:text-zinc-900 active:bg-zinc-300/70 sm:hidden dark:text-zinc-200 dark:hover:bg-zinc-800/70 dark:hover:text-white dark:active:bg-zinc-700/70"
              aria-label="Open search"
            >
              <Search aria-hidden="true" className="h-5 w-5" />
            </button>
          </div>

          {/* Center Section: Desktop Search Bar */}
          <div className="mx-4 hidden max-w-150 flex-1 items-center justify-center sm:flex sm:w-80 md:w-112.5 lg:w-150">
            <SearchInput />
          </div>

          {/* Right Section: Watchlist Drawer & Theme Toggle */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <WatchlistDrawer />
            <ThemeToggle />
          </div>
        </>
      )}
    </header>
  );
}