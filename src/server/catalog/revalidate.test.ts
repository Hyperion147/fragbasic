import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { revalidatePath, revalidateTag } = vi.hoisted(() => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath, revalidateTag, unstable_cache: vi.fn() }));

import { revalidateAffiliateSurfaces } from "@/server/affiliates/revalidate";
import { CATALOG_MODULE_LABELS, type CatalogModule } from "./modules";
import { revalidateCatalog } from "./revalidate";

const APP = join(process.cwd(), "src/app");
const EVERY = Object.keys(CATALOG_MODULE_LABELS) as CatalogModule[];
const PADS: CatalogModule[] = ["mousepads", "glasspads"];

/** The CMS modules behind each server file that a cached page can read from. */
const READERS: Record<string, CatalogModule[]> = {
  pads: PADS,
  iems: ["iems"],
  accessories: ["accessories"],
  comparisons: ["comparisons"],
  "best-pages": ["best-pages"],
  guides: ["guides"],
  search: EVERY,
  sitemap: EVERY,
  setup: [...PADS, "iems"],
};

const cachedRoutes = readdirSync(APP, { recursive: true, encoding: "utf8" })
  .filter((file) => /(^|\/)(page\.tsx|route\.ts)$/.test(file))
  .map((file) => ({ route: `/${file.replace(/\/?(page\.tsx|route\.ts)$/, "")}`, source: readFileSync(join(APP, file), "utf8") }))
  .filter(({ source }) => /export const revalidate = \d+/.test(source));

function modulesRead(source: string) {
  const modules = new Set<CatalogModule>();
  for (const [, reader] of source.matchAll(/from "@\/server\/catalog\/([\w-]+)"/g)) {
    if (reader === "latest-added") {
      const named = [...source.matchAll(/getPublicLatestAddedFor\("([\w-]+)"\)/g)].map(([, name]) => name as CatalogModule);
      for (const name of named.length ? named : [...PADS, "iems" as const]) modules.add(name);
      continue;
    }
    expect(READERS, `Say which CMS modules ${reader} reads`).toHaveProperty([reader]);
    for (const name of READERS[reader]) modules.add(name);
  }
  return modules;
}

describe("page refresh after a CMS save", () => {
  beforeEach(() => {
    revalidatePath.mockClear();
    revalidateTag.mockClear();
  });
  const refreshed = () => new Set(revalidatePath.mock.calls.map(([path]) => path as string));

  it("finds the cached pages", () => {
    expect(cachedRoutes.length).toBeGreaterThan(20);
  });

  it.each(EVERY)("refreshes every cached page that reads %s", (module) => {
    revalidateCatalog(module);
    const paths = refreshed();
    const missed = cachedRoutes.filter(({ route, source }) => modulesRead(source).has(module) && !paths.has(route));
    expect(missed.map(({ route }) => route)).toEqual([]);
  });

  it.each(EVERY)("expires the shared %s data at once", (module) => {
    revalidateCatalog(module);
    expect(revalidateTag.mock.calls).toEqual([[`catalog:${module}`, { expire: 0 }]]);
  });

  it("refreshes every cached page that shows store offers", () => {
    revalidateAffiliateSurfaces();
    const paths = refreshed();
    const missed = cachedRoutes.filter(({ route, source }) => source.includes("@/server/affiliates/repo") && !paths.has(route));
    expect(missed.map(({ route }) => route)).toEqual([]);
  });
});
