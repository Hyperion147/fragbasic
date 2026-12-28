import * as repo from "@/server/iems/repo";
import type { Iem } from "@/types/iem";
import { sharedCatalogRead } from "./shared-read";

/**
 * Public IEM reads. Draft rows stay in the CMS and are never exposed here.
 */
export const getPublicIems = sharedCatalogRead("iems", async (): Promise<Iem[]> => {
  const rows = await repo.listIems();
  return rows
    .filter((row) => row.status === "published")
    .map((row) => ({ ...row.data, updatedAt: row.updatedAt.toISOString(), createdAt: row.createdAt.toISOString() }) as Iem);
});

export async function getPublicIemBySlug(slug: string): Promise<Iem | null> {
  return (await getPublicIems()).find((entry) => entry.slug === slug) ?? null;
}

export async function getPublicIemSlugs(): Promise<string[]> {
  return (await getPublicIems()).map((iem) => iem.slug);
}
