import {
  Home,
  Flame,
  LayoutGrid,
  UserStar,
  Clapperboard,
  History,
  LucideIcon,
} from "lucide-react";

export interface INavItem {
  title: string;
  path: string;
  icon?: LucideIcon | null;
}

export const NAV_ITEMS: INavItem[] = [
  { title: "Home", path: "/", icon: Home },
  { title: "Most Viewed", path: "/most-viewed", icon: Flame },
  { title: "Categories", path: "/categories", icon: LayoutGrid },
  { title: "Models", path: "/models", icon: UserStar },
  { title: "Studios", path: "/studios", icon: Clapperboard },
  { title: "History", path: "/history", icon: History },
];

export const FOOTER_ITEMS: INavItem[] = [
  // Left Column (Legal & Privacy Policies)
  { title: "Terms of Use", path: "/terms-of-use" },
  { title: "Privacy Policy", path: "/privacy-policy" },
  { title: "Disclaimer", path: "/disclaimer" },
  { title: "DMCA", path: "/dmca" },

  // Right Column (Compliance, Reporting & Contact)
  { title: "18 U.S.C. 2257", path: "/18-usc-2257" },
  { title: "Abuse / Report", path: "/abuse" },
  { title: "Contact Us", path: "/contact" },
];
