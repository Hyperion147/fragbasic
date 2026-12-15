import { eq } from "drizzle-orm";
import { reviewDerivedGearId } from "@/features/setup-catalog/catalog";
import { findPadDependents } from "@/server/catalog/reference-checks";
import { db } from "@/db";
import { accountSetupItems, bestPages, comparisons, glasspads, guides, mousepads, setupGearModels } from "@/db/schema";

/**
 * Slugs from both table-backed pad collections. The public catalog treats
 * mousepads and glasspads as one union, so editorial references must resolve
 * against the union as well.
 */
export async function getPadSlugs(publishedOnly = false): Promise<Set<string>> {
  const [soft, glass] = await Promise.all([
    db.select({ slug: mousepads.slug, status: mousepads.status }).from(mousepads),
    db.select({ slug: glasspads.slug, status: glasspads.status }).from(glasspads),
  ]);

  return new Set([
    ...soft.filter((row) => !publishedOnly || row.status === "published").map((row) => row.slug),
    ...glass.filter((row) => !publishedOnly || row.status === "published").map((row) => row.slug),
  ]);
}

export async function findMissingPadSlugs(slugs: readonly string[], publishedOnly = false) {
  const available = await getPadSlugs(publishedOnly);
  return [...new Set(slugs)].filter((slug) => !available.has(slug));
}

export async function getPadDependents(slug: string, publishedOnly = false) {
  const [soft, glass, comparisonRows, bestPageRows, guideRows] = await Promise.all([
    db.select().from(mousepads), db.select().from(glasspads),
    db.select().from(comparisons), db.select().from(bestPages), db.select().from(guides),
  ]);
  return findPadDependents({ pads: [...soft, ...glass], comparisons: comparisonRows, bestPages: bestPageRows, guides: guideRows }, slug, publishedOnly);
}

/** Prevents reusing a historical review-derived gear ID that already exists in gear_models. */
export async function hasPersistedReviewGearModel(category: "mousepad" | "iem", id: string) {
  const rows = await db
    .select({ id: setupGearModels.id })
    .from(setupGearModels)
    .where(eq(setupGearModels.id, reviewDerivedGearId(category, id)))
    .limit(1);
  return rows.length > 0;
}

/** Detects whether any user setup currently references a review-derived gear ID. */
export async function hasSavedSetupItemsForGearModel(category: "mousepad" | "iem", id: string) {
  const rows = await db
    .select({ id: accountSetupItems.id })
    .from(accountSetupItems)
    .where(eq(accountSetupItems.gearModelId, reviewDerivedGearId(category, id)))
    .limit(1);
  return rows.length > 0;
}
