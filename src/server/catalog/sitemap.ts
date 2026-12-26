import type { MetadataRoute } from "next";

import { getApprovedMouseSkateImage } from "@/lib/accessories/mouse-skates";
import { EDITORIAL_BEST_PAGES } from "@/lib/best-page-guides";
import { getBrandSlug } from "@/lib/brands";
import { getAbsoluteUrl } from "@/lib/seo";
import * as mousepads from "@/server/mousepads/repo";
import * as glasspads from "@/server/glasspads/repo";
import * as iems from "@/server/iems/repo";
import * as accessories from "@/server/accessories/repo";
import * as comparisons from "@/server/comparisons/repo";
import {
  curatedGlasspadComparisons,
  curatedIemComparisons,
} from "@/lib/curated-comparisons";
import * as bestPages from "@/server/best-pages/repo";
import * as guides from "@/server/guides/repo";

const PUBLIC_ROUTES = [
  "/", "/editorial-policy", "/disclosure", "/mousepads", "/mousepads/brand",
  "/mousepads/finder", "/mousepads/glasspads", "/mousepads/guides", "/mousepads/compare",
  "/mousepads/compare/universal", "/iems", "/iems/compare",
  "/accessories/mouse-skates", "/accessories/mouse-skates/compare", "/best",
  "/sitemap",
] as const;

/** Only public pages belong here; API, CMS, search/filter URLs are excluded. */
export async function getPublicSitemap(): Promise<MetadataRoute.Sitemap> {
  const catalog = await getCatalogSitemap();
  const seen = new Set(catalog.map((entry) => entry.url));
  const editorialBest = EDITORIAL_BEST_PAGES
    .map((page) => ({
      url: getAbsoluteUrl(`/best/${page.slug}`),
      lastModified: new Date(page.updatedAt),
    }))
    .filter((entry) => !seen.has(entry.url));
  return [
    ...PUBLIC_ROUTES.map((path) => ({ url: getAbsoluteUrl(path) })),
    ...catalog,
    ...editorialBest,
  ];
}

// Use database modification timestamps, rather than build time or an embedded
// editorial date that may no longer reflect the latest published content.
export async function getCatalogSitemap(): Promise<MetadataRoute.Sitemap> {
  const [soft, glass, audio, skates, matchups, best, articles] = await Promise.all([
    mousepads.listMousepads(), glasspads.listGlasspads(), iems.listIems(),
    accessories.listMouseSkates(), comparisons.listComparisons(),
    bestPages.listBestPages(), guides.listGuides(),
  ]);
  const pads = [...soft, ...glass].filter((row) => row.status === "published");
  const publicSlugs = new Set(pads.map((row) => row.slug));
  const entries: MetadataRoute.Sitemap = [];
  const brands = new Map<string, Date>();

  for (const row of pads) {
    entries.push({
      url: getAbsoluteUrl(`/mousepads/${row.slug}`),
      lastModified: row.updatedAt,
      images: [getAbsoluteUrl(row.data.images.main)],
    });
    const slug = getBrandSlug(row.brand);
    const previous = brands.get(slug);
    if (!previous || row.updatedAt > previous) brands.set(slug, row.updatedAt);
  }
  for (const [slug, lastModified] of brands) {
    entries.push({ url: getAbsoluteUrl(`/mousepads/brand/${slug}`), lastModified });
  }
  for (const row of audio.filter((row) => row.status === "published")) {
    entries.push({
      url: getAbsoluteUrl(`/iems/${row.slug}`), lastModified: row.updatedAt,
      images: [getAbsoluteUrl(row.data.images.main)],
    });
  }
  for (const row of skates.filter((row) => row.status === "published")) {
    const approvedImage = getApprovedMouseSkateImage(row.data);
    entries.push({
      url: getAbsoluteUrl(`/accessories/mouse-skates/${row.slug}`),
      lastModified: row.updatedAt,
      ...(approvedImage ? { images: [getAbsoluteUrl(approvedImage.src)] } : {}),
    });
  }
  const groups = [
    { prefix: "/mousepads/compare", rows: matchups.filter((row) =>
      publicSlugs.has(row.data.leftSlug) && publicSlugs.has(row.data.rightSlug)) },
    { prefix: "/best", rows: best },
    { prefix: "/mousepads/guides", rows: articles },
  ];
  for (const { prefix, rows } of groups) {
    for (const row of rows.filter((row) => row.status === "published")) {
      entries.push({ url: getAbsoluteUrl(`${prefix}/${row.slug}`), lastModified: row.updatedAt });
    }
  }
  for (const comparison of curatedGlasspadComparisons) {
    entries.push({ url: getAbsoluteUrl(`/mousepads/compare/${comparison.slug}`) });
  }
  for (const comparison of curatedIemComparisons) {
    entries.push({ url: getAbsoluteUrl(`/iems/compare/${comparison.slug}`) });
  }
  // Preserve the newest real modification date when a URL exists in both catalogs.
  const unique = new Map<string, MetadataRoute.Sitemap[number]>();
  for (const entry of entries) {
    const previous = unique.get(entry.url);
    if (!previous) {
      unique.set(entry.url, entry);
      continue;
    }
    const previousTime = previous.lastModified
      ? new Date(previous.lastModified).getTime()
      : Number.NEGATIVE_INFINITY;
    const nextTime = entry.lastModified
      ? new Date(entry.lastModified).getTime()
      : Number.NEGATIVE_INFINITY;
    if (nextTime > previousTime) {
      unique.set(entry.url, entry);
    }
  }
  return [...unique.values()];
}
