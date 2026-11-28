"use client";

import React, { useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { TextAlignStart } from "lucide-react";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { NavbarLogo } from "./NavbarLogo";
import { FOOTER_ITEMS, NAV_ITEMS } from "@/constants/navigation";
import { SITE_CONFIG } from "@/constants/siteConfig";

const emptySubscribe = () => () => {};

function getClientMountedSnapshot(): boolean {
  return true;
}

function getServerMountedSnapshot(): boolean {
  return false;
}

/**
 * Slide-out left navigation drawer displaying primary routes,
 * legal/compliance links, and copyright footer information.
 */
export function AppSidebar() {
  const pathname = usePathname();
  const isMounted = useSyncExternalStore(
    emptySubscribe,
    getClientMountedSnapshot,
    getServerMountedSnapshot,
  );
  const currentYear = new Date().getFullYear();

  return (
    <Drawer direction="left">
      <DrawerTrigger asChild>
        <button
          type="button"
          aria-label="Open navigation menu"
          className="flex cursor-pointer items-center justify-center rounded-md p-2 transition-colors hover:bg-muted"
        >
          <TextAlignStart aria-hidden="true" className="h-5.5 w-5.5" />
        </button>
      </DrawerTrigger>

      <DrawerContent className="flex h-full w-[80vw]! max-w-75! flex-col rounded-none! border-r border-navbar-border bg-navbar-bg! supports-backdrop-filter:backdrop-blur-none! dark:border-navbar-border dark:bg-navbar-bg!">
        {/* Fixed Drawer Header */}
        <DrawerHeader className="flex h-16 shrink-0 flex-row items-center space-x-2 border-b border-navbar-border px-6 text-left">
          <DrawerClose asChild>
            <button
              type="button"
              aria-label="Close navigation menu"
              className="flex cursor-pointer items-center justify-center rounded-md p-2 transition-colors hover:bg-muted"
            >
              <TextAlignStart aria-hidden="true" className="h-5.5 w-5.5" />
            </button>
          </DrawerClose>
          <NavbarLogo />
        </DrawerHeader>

        {/* Scrollable Primary Navigation Links */}
        <nav
          aria-label="Main navigation"
          className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto p-4"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              isMounted &&
              (item.path === "/"
                ? pathname === "/"
                : pathname.startsWith(item.path));

            return (
              <DrawerClose key={item.path} asChild>
                <Link
                  href={item.path}
                  aria-current={isActive ? "page" : undefined}
                  className={`flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-all ${
                    isActive
                      ? "bg-brand-500 text-white shadow-sm"
                      : "text-foreground/80 hover:bg-muted hover:text-foreground"
                  }`}
                >
                  {Icon && (
                    <Icon
                      aria-hidden="true"
                      className={`h-5 w-5 ${
                        isActive ? "text-white" : "text-muted-foreground"
                      }`}
                    />
                  )}
                  <span className="text-sm">{item.title}</span>
                </Link>
              </DrawerClose>
            );
          })}
        </nav>

        {/* Fixed Drawer Footer with Legal Links & Copyright */}
        <DrawerFooter className="shrink-0 border-t border-zinc-300 p-4 dark:border-zinc-800">
          <div className="flex flex-col gap-y-3.5 text-xs text-muted-foreground">
            <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1.5 text-center leading-relaxed">
              {FOOTER_ITEMS.map((item, index) => (
                <React.Fragment key={item.path}>
                  <DrawerClose asChild>
                    <Link
                      href={item.path}
                      className="transition-colors hover:text-foreground"
                    >
                      {item.title}
                    </Link>
                  </DrawerClose>
                  {index < FOOTER_ITEMS.length - 1 && (
                    <span
                      aria-hidden="true"
                      className="text-[10px] text-zinc-400 select-none dark:text-zinc-600"
                    >
                      &bull;
                    </span>
                  )}
                </React.Fragment>
              ))}
            </div>

            <span className="text-center text-[11px] font-normal opacity-70">
              &copy; {currentYear} {SITE_CONFIG.name}. All rights reserved.
            </span>
          </div>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
