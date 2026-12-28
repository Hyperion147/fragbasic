import * as repo from "@/server/accessories/repo";
import type { MouseSkate } from "@/types/accessory";
import { sharedCatalogRead } from "./shared-read";

/**
 * Public mouse skate reads. Draft rows stay in the CMS and are never exposed.
 */
export const getPublicMouseSkates = sharedCatalogRead("accessories", async (): Promise<MouseSkate[]> => {
  const rows = await repo.listMouseSkates();
  return rows
    .filter((row) => row.status === "published")
    .map((row) => ({ ...row.data, updatedAt: row.updatedAt.toISOString(), createdAt: row.createdAt.toISOString() }) as MouseSkate);
});

export async function getPublicMouseSkateBySlug(slug: string): Promise<MouseSkate | null> {
  return (await getPublicMouseSkates()).find((entry) => entry.slug === slug) ?? null;
}

export async function getPublicMouseSkateSlugs(): Promise<string[]> {
  return (await getPublicMouseSkates()).map((skate) => skate.slug);
}
