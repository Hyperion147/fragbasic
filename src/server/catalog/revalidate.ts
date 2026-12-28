import { revalidatePath, revalidateTag } from "next/cache";

import type { CatalogModule } from "./modules";
import { catalogTag } from "./shared-read";

type RouteConfig = {
  literals: string[];
  dynamic: Array<{ path: string; type: "page" | "layout" }>;
};

const SHARED_PATHS = ["/", "/sitemap", "/sitemap.xml", "/api/search-index"];

const PAD_ROUTES: RouteConfig = {
  literals: [
    ...SHARED_PATHS,
    "/mousepads",
    "/mousepads/brand",
    "/api/account/setup-catalog",
    "/mousepads/finder",
    "/mousepads/glasspads",
    "/mousepads/compare",
    "/mousepads/compare/universal",
    "/mousepads/guides",
    "/best",
  ],
  dynamic: [
    { path: "/mousepads/[slug]", type: "page" },
    { path: "/mousepads/brand/[slug]", type: "page" },
    { path: "/mousepads/compare/[slug]", type: "page" },
    { path: "/mousepads/guides/[slug]", type: "page" },
    { path: "/best/[slug]", type: "page" },
  ],
};

const MODULE_ROUTES: Record<CatalogModule, RouteConfig> = {
  mousepads: PAD_ROUTES,
  glasspads: PAD_ROUTES,
  iems: {
    literals: [...SHARED_PATHS, "/api/account/setup-catalog", "/iems", "/iems/compare", "/best"],
    dynamic: [
      { path: "/iems/[slug]", type: "page" },
      { path: "/iems/compare/[slug]", type: "page" },
      { path: "/best/[slug]", type: "page" },
    ],
  },
  accessories: {
    literals: [
      ...SHARED_PATHS,
      "/accessories/mouse-skates",
      "/accessories/mouse-skates/browse",
      "/accessories/mouse-skates/compare",
      "/best",
    ],
    dynamic: [
      { path: "/accessories/mouse-skates/[slug]", type: "page" },
      { path: "/best/[slug]", type: "page" },
    ],
  },
  comparisons: {
    literals: [
      ...SHARED_PATHS,
      "/mousepads/compare",
      "/mousepads/compare/universal",
    ],
    dynamic: [
      { path: "/mousepads/compare/[slug]", type: "page" },
      { path: "/mousepads/[slug]", type: "page" },
      { path: "/mousepads/brand/[slug]", type: "page" },
    ],
  },
  "best-pages": {
    literals: [...SHARED_PATHS, "/best"],
    dynamic: [{ path: "/best/[slug]", type: "page" }],
  },
  guides: {
    literals: [...SHARED_PATHS, "/mousepads/guides"],
    dynamic: [{ path: "/mousepads/guides/[slug]", type: "page" }],
  },
};

/**
 * Revalidate the shared catalog data and every public page and generated
 * artifact that can depend on a catalog module. Called from admin route handlers after successful writes.
 * Pages otherwise only refresh once a day, so a path missing here stays stale.
 */
export function revalidateCatalog(...modules: CatalogModule[]) {
  const literals = new Set<string>();
  const dynamic = new Map<string, "page" | "layout">();

  for (const sourceModule of modules) {
    const routes = MODULE_ROUTES[sourceModule];
    for (const path of routes.literals) literals.add(path);
    for (const route of routes.dynamic) dynamic.set(route.path, route.type);
  }

  // Expire at once: "max" would let the next page rebuild from the old data.
  for (const sourceModule of modules) revalidateTag(catalogTag(sourceModule), { expire: 0 });
  for (const path of literals) revalidatePath(path);
  for (const [path, type] of dynamic) revalidatePath(path, type);
}
