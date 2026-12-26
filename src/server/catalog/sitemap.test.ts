import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/server/mousepads/repo", () => ({ listMousepads: vi.fn() }));
vi.mock("@/server/glasspads/repo", () => ({ listGlasspads: vi.fn() }));
vi.mock("@/server/iems/repo", () => ({ listIems: vi.fn() }));
vi.mock("@/server/accessories/repo", () => ({ listMouseSkates: vi.fn() }));
vi.mock("@/server/comparisons/repo", () => ({ listComparisons: vi.fn() }));
vi.mock("@/server/best-pages/repo", () => ({ listBestPages: vi.fn() }));
vi.mock("@/server/guides/repo", () => ({ listGuides: vi.fn() }));

import { listMousepads } from "@/server/mousepads/repo";
import { listGlasspads } from "@/server/glasspads/repo";
import { listIems } from "@/server/iems/repo";
import { listMouseSkates } from "@/server/accessories/repo";
import { listComparisons } from "@/server/comparisons/repo";
import { listBestPages } from "@/server/best-pages/repo";
import { listGuides } from "@/server/guides/repo";
import { getCatalogSitemap, getPublicSitemap } from "./sitemap";

// Only the fields consumed by the sitemap are needed in these database fixtures.
function rows(loader: (...args: never[]) => unknown, values: unknown[]) {
  vi.mocked(loader).mockResolvedValue(values as never);
}
const updatedAt = new Date("2026-10-01T00:00:00Z");
const pad = { slug: "test", brand: "ESPTiger", status: "published", updatedAt, data: { images: { main: "/test.png" } } };

beforeEach(() => {
  for (const loader of [listMousepads, listGlasspads, listIems, listMouseSkates, listComparisons, listBestPages, listGuides]) rows(loader, []);
});

describe("catalog sitemap", () => {
  it("includes IEMs and public entry points but excludes draft and private URLs", async () => {
    rows(listIems, [pad, { ...pad, slug: "draft-iem", status: "draft" }]);
    const urls = (await getPublicSitemap()).map((entry) => entry.url);
    expect(urls).toEqual(expect.arrayContaining(["https://fragbasic.fun/", "https://fragbasic.fun/iems", "https://fragbasic.fun/iems/test", "https://fragbasic.fun/mousepads/finder"]));
    expect(urls.some((url) => /draft-iem|cms67|\/api\/|\?/.test(url))).toBe(false);
  });
  it("includes code-defined best guides even when the database has no best pages", async () => {
    const urls = (await getPublicSitemap()).map((entry) => entry.url);
    expect(urls).toEqual(expect.arrayContaining([
      "https://fragbasic.fun/best/mouse-skates",
      "https://fragbasic.fun/best/gaming-iems",
      "https://fragbasic.fun/best/budget-iems-india",
      "https://fragbasic.fun/best/cs2-mousepads",
    ]));
  });
  it("retains the newest timestamp across duplicate catalog records", async () => {
    rows(listMousepads, [{ ...pad, updatedAt: new Date("2026-11-01") }]);
    rows(listGlasspads, [pad]);
    const entries = await getCatalogSitemap();
    expect(entries.find((entry) => entry.url.endsWith("/mousepads/test"))?.lastModified).toEqual(new Date("2026-11-01"));
  });
  it("excludes drafts and preserves database timestamps and images", async () => {
    rows(listMousepads, [pad, { ...pad, slug: "draft", status: "draft" }]);
    const entries = await getCatalogSitemap();
    const catalogEntries = entries.filter((entry) =>
      entry.url === "https://fragbasic.fun/mousepads/test" ||
      entry.url === "https://fragbasic.fun/mousepads/brand/esports-tiger",
    );
    expect(catalogEntries).toHaveLength(2);
    expect(catalogEntries[0]).toEqual({ url: "https://fragbasic.fun/mousepads/test", lastModified: updatedAt, images: ["https://fragbasic.fun/test.png"] });
    expect(catalogEntries[1].url).toBe("https://fragbasic.fun/mousepads/brand/esports-tiger");
    expect(entries.map((entry) => entry.url)).toEqual(expect.arrayContaining([
      "https://fragbasic.fun/mousepads/compare/wallhack-sp-005-vs-razer-atlas",
      "https://fragbasic.fun/iems/compare/truthear-hexa-vs-simgot-supermix-4",
    ]));
  });
  it("excludes comparisons whose products cannot render publicly", async () => {
    rows(listMousepads, [pad]);
    rows(listComparisons, [
      { slug: "valid", status: "published", updatedAt, data: { leftSlug: "test", rightSlug: "test" } },
      { slug: "broken", status: "published", updatedAt, data: { leftSlug: "test", rightSlug: "draft" } },
      { slug: "draft", status: "draft", updatedAt, data: { leftSlug: "test", rightSlug: "test" } },
    ]);
    const urls = (await getCatalogSitemap()).map((entry) => entry.url);
    expect(urls).toContain("https://fragbasic.fun/mousepads/compare/valid");
    expect(urls.some((url) => /broken|draft/.test(url))).toBe(false);
  });
  it("deduplicates product URLs across cloth and glass catalogs", async () => {
    rows(listMousepads, [pad]); rows(listGlasspads, [pad]);
    const urls = (await getCatalogSitemap()).map((entry) => entry.url);
    expect(new Set(urls).size).toBe(urls.length);
  });
  it("includes published India glasspad slugs and brand pages", async () => {
    rows(listGlasspads, [
      { ...pad, slug: "tekkusai-kohaku", brand: "Tekkusai" },
      { ...pad, slug: "yuki-aim-demon1", brand: "Yuki Aim" },
      { ...pad, slug: "draft-glass", brand: "Tekkusai", status: "draft" },
    ]);
    const urls = (await getCatalogSitemap()).map((entry) => entry.url);
    expect(urls).toEqual(expect.arrayContaining([
      "https://fragbasic.fun/mousepads/tekkusai-kohaku",
      "https://fragbasic.fun/mousepads/yuki-aim-demon1",
      "https://fragbasic.fun/mousepads/brand/tekkusai",
      "https://fragbasic.fun/mousepads/brand/yuki-aim",
    ]));
    expect(urls.some((url) => url.includes("draft-glass"))).toBe(false);
  });
  it("includes published editorial and accessory routes with real dates", async () => {
    for (const loader of [listGuides, listBestPages, listMouseSkates]) rows(loader, [{ slug: "test", status: "published", updatedAt }]);
    const entries = await getCatalogSitemap();
    expect(entries.map((entry) => entry.url)).toEqual(expect.arrayContaining([
      "https://fragbasic.fun/mousepads/guides/test", "https://fragbasic.fun/best/test", "https://fragbasic.fun/accessories/mouse-skates/test",
    ]));
    expect(
      entries
        .filter((entry) =>
          [
            "https://fragbasic.fun/mousepads/guides/test",
            "https://fragbasic.fun/best/test",
            "https://fragbasic.fun/accessories/mouse-skates/test",
          ].includes(entry.url),
        )
        .every((entry) => entry.lastModified === updatedAt),
    ).toBe(true);
  });
  it("includes approved skate images in sitemap and ignores unverified candidate images", async () => {
    rows(listMouseSkates, [
      {
        slug: "approved-skate",
        status: "published",
        updatedAt,
        data: { brand: "Xraypad", name: "Jade", images: { main: "https://res.cloudinary.com/demo/image/upload/v1/jade.webp", rights: "original" } },
      },
      {
        slug: "candidate-only-skate",
        status: "published",
        updatedAt,
        data: { brand: "PMM", name: "Smoothies", images: { main: null, candidate: { assetUrl: "https://pmm.gg/smoothies.png", rights: "unverified" } } },
      },
    ]);
    const entries = await getCatalogSitemap();
    expect(entries.find((entry) => entry.url.endsWith("/approved-skate"))?.images).toEqual([
      "https://res.cloudinary.com/demo/image/upload/v1/jade.webp",
    ]);
    expect(entries.find((entry) => entry.url.endsWith("/candidate-only-skate"))?.images).toBeUndefined();
  });
});
