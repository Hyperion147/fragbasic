import type { GuideDataInput } from "@/schemas/guide";
import * as repo from "@/server/guides/repo";
import { sharedCatalogRead } from "./shared-read";

export type PublicGuide = GuideDataInput & { updatedAt: string; createdAt: string };

export const getPublicGuides = sharedCatalogRead("guides", async (): Promise<PublicGuide[]> => {
  const rows = await repo.listGuides();
  return rows.filter((row) => row.status === "published").map((row) => ({ ...row.data, updatedAt: row.updatedAt.toISOString(), createdAt: row.createdAt.toISOString() }));
});

export async function getPublicGuideBySlug(slug: string): Promise<PublicGuide | null> {
  return (await getPublicGuides()).find((entry) => entry.slug === slug) ?? null;
}

export async function getPublicGuideSlugs(): Promise<string[]> {
  return (await getPublicGuides()).map((guide) => guide.slug);
}
