import { EDITORIAL_BEST_PAGES } from "@/lib/best-page-guides";
import { getBestPageProductType } from "@/lib/best-page-guides";
import type { BestPageDataInput } from "@/schemas/best-page";
import * as repo from "@/server/best-pages/repo";
import { sharedCatalogRead } from "./shared-read";

export type PublicBestPage = BestPageDataInput & {
  productType: NonNullable<BestPageDataInput["productType"]>;
  updatedAt: string;
  createdAt: string;
};

function toPublicBestPage(
  data: BestPageDataInput,
  timestamps: { updatedAt: string; createdAt: string },
): PublicBestPage {
  return {
    ...data,
    productType: getBestPageProductType(data),
    ...timestamps,
  };
}

function editorialPublicPages(): PublicBestPage[] {
  return EDITORIAL_BEST_PAGES.map((page) =>
    toPublicBestPage(page, { updatedAt: page.updatedAt, createdAt: page.createdAt }),
  );
}

const loadBestPages = sharedCatalogRead("best-pages", async () => {
  const rows = await repo.listBestPages();
  return {
    published: rows
      .filter((row) => row.status === "published")
      .map((row) =>
        toPublicBestPage(row.data, {
          updatedAt: row.updatedAt.toISOString(),
          createdAt: row.createdAt.toISOString(),
        }),
      ),
    draftSlugs: rows.filter((row) => row.status === "draft").map((row) => row.slug),
  };
});

/**
 * Public best-page reads. Draft rows stay in the CMS and are never exposed.
 * Code-defined guides fill in when the database is empty or a slug is missing,
 * which keeps isolated preview builds and prerender from dropping new routes.
 */
export async function getPublicBestPages(): Promise<PublicBestPage[]> {
  const { published } = await loadBestPages();
  const seen = new Set(published.map((page) => page.slug));
  const extras = editorialPublicPages().filter((page) => !seen.has(page.slug));
  return [...published, ...extras].sort((a, b) => a.title.localeCompare(b.title));
}

export async function getPublicBestPageBySlug(slug: string): Promise<PublicBestPage | null> {
  const { published, draftSlugs } = await loadBestPages();
  const page = published.find((entry) => entry.slug === slug);
  if (page) return page;
  if (draftSlugs.includes(slug)) return null;
  return editorialPublicPages().find((entry) => entry.slug === slug) ?? null;
}

export async function getPublicBestPageSlugs(): Promise<string[]> {
  return (await getPublicBestPages()).map((page) => page.slug);
}
