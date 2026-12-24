import type { LucideIcon } from "lucide-react";
import {
  Activity,
  BookOpen,
  Columns2,
  Headphones,
  LayoutDashboard,
  Layers,
  Link2,
  Mouse,
  Sparkles,
  SquareStack,
} from "lucide-react";

export type CmsNavItem = {
  href: string;
  label: string;
  description: string;
  icon: LucideIcon;
  group: "Workspace" | "Catalog" | "Editorial" | "Partnerships";
  createHref?: string;
  createLabel?: string;
};

export const CMS_NAV: CmsNavItem[] = [
  {
    href: "/cms67/dashboard",
    label: "Overview",
    description: "Catalog counts, recent work, and health",
    icon: LayoutDashboard,
    group: "Workspace",
  },
  {
    href: "/cms67/health",
    label: "Health",
    description: "Schema, image, and reference checks",
    icon: Activity,
    group: "Workspace",
  },
  {
    href: "/cms67/mousepads",
    label: "Mousepads",
    description: "Cloth and hybrid pad records",
    icon: Mouse,
    group: "Catalog",
    createHref: "/cms67/mousepads/new",
    createLabel: "Add mousepad",
  },
  {
    href: "/cms67/glasspads",
    label: "Glasspads",
    description: "Dedicated glass surface catalog",
    icon: Layers,
    group: "Catalog",
    createHref: "/cms67/glasspads/new",
    createLabel: "Add glasspad",
  },
  {
    href: "/cms67/iems",
    label: "IEMs",
    description: "In-ear monitor reviews",
    icon: Headphones,
    group: "Catalog",
    createHref: "/cms67/iems/new",
    createLabel: "Add IEM",
  },
  {
    href: "/cms67/mouse-skates",
    label: "Mouse-skates",
    description: "Skate and accessory records",
    icon: SquareStack,
    group: "Catalog",
    createHref: "/cms67/mouse-skates/new",
    createLabel: "Add mouse-skate",
  },
  {
    href: "/cms67/comparisons",
    label: "Comparisons",
    description: "Head-to-head pad matchups",
    icon: Columns2,
    group: "Editorial",
    createHref: "/cms67/comparisons/new",
    createLabel: "Add comparison",
  },
  {
    href: "/cms67/best-pages",
    label: "Best pages",
    description: "Buying guides and ranked picks",
    icon: Sparkles,
    group: "Editorial",
    createHref: "/cms67/best-pages/new",
    createLabel: "Add best page",
  },
  {
    href: "/cms67/guides",
    label: "Guides",
    description: "Long-form editorial guides",
    icon: BookOpen,
    group: "Editorial",
    createHref: "/cms67/guides/new",
    createLabel: "Add guide",
  },
  {
    href: "/cms67/affiliates",
    label: "Affiliate Links",
    description: "Retailer offers, store tags, coupons, and click summaries",
    icon: Link2,
    group: "Partnerships",
  },
];

export const CMS_NAV_GROUPS = [
  "Workspace",
  "Catalog",
  "Editorial",
  "Partnerships",
] as const;

export function isCmsNavActive(pathname: string, href: string) {
  if (href === "/cms67/dashboard") {
    return pathname === href;
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}
