import { and, eq, sql } from "drizzle-orm";

import { db, withCatalogTransaction } from "@/db";
import { affiliateOffers, glasspads } from "@/db/schema";
import { mousepadSchema } from "@/schemas/mousepad";
import {
  applyExistingGlasspadIndiaUpdate,
  type IndiaGlasspadManifest,
} from "./india-seed";

export type IndiaGlasspadSeedPlan = {
  inserts: string[];
  updates: string[];
  skippedPublished: string[];
  existingPatches: string[];
  missingExisting: string[];
  affiliateInserts: number;
  affiliateUpdates: number;
  affiliateSkippedMissingTable: boolean;
};

export type IndiaGlasspadSeedResult = IndiaGlasspadSeedPlan & {
  applied: boolean;
};

async function loadGlasspad(slug: string) {
  const rows = await db.select().from(glasspads).where(eq(glasspads.slug, slug)).limit(1);
  return rows[0] ?? null;
}

async function affiliateOffersTableReady() {
  const rows = await db.execute<{ rel: string | null }>(
    sql`select to_regclass('public.affiliate_offers') as rel`,
  );
  return Boolean(rows[0]?.rel);
}

async function planAffiliateOffers(manifest: IndiaGlasspadManifest) {
  if (!(await affiliateOffersTableReady())) {
    return { inserts: 0, updates: 0, missingTable: true };
  }
  const existing = await db.select().from(affiliateOffers);
  let inserts = 0;
  let updates = 0;
  for (const offer of manifest.affiliateOffers) {
    const match = existing.find(
      (row) =>
        row.productType === offer.productType &&
        row.productSlug === offer.productSlug &&
        row.region === offer.region &&
        row.storeName === offer.storeName &&
        row.affiliateUrl === offer.affiliateUrl,
    );
    if (!match) inserts += 1;
    else updates += 1;
  }
  return { inserts, updates, missingTable: false };
}

export async function planIndiaGlasspadSeed(
  manifest: IndiaGlasspadManifest,
): Promise<IndiaGlasspadSeedPlan> {
  const inserts: string[] = [];
  const updates: string[] = [];
  const skippedPublished: string[] = [];
  const existingPatches: string[] = [];
  const missingExisting: string[] = [];

  for (const row of manifest.glasspads) {
    const current = await loadGlasspad(row.slug);
    if (!current) inserts.push(row.slug);
    else if (current.status === "published") skippedPublished.push(row.slug);
    else updates.push(row.slug);
  }

  for (const update of manifest.existingUpdates) {
    const current = await loadGlasspad(update.slug);
    if (!current) missingExisting.push(update.slug);
    else existingPatches.push(update.slug);
  }

  const affiliates = await planAffiliateOffers(manifest);
  return {
    inserts,
    updates,
    skippedPublished,
    existingPatches,
    missingExisting,
    affiliateInserts: affiliates.inserts,
    affiliateUpdates: affiliates.updates,
    affiliateSkippedMissingTable: affiliates.missingTable,
  };
}

async function upsertAffiliateOffers(manifest: IndiaGlasspadManifest) {
  for (const offer of manifest.affiliateOffers) {
    const matches = await db
      .select()
      .from(affiliateOffers)
      .where(
        and(
          eq(affiliateOffers.productType, offer.productType),
          eq(affiliateOffers.productSlug, offer.productSlug),
          eq(affiliateOffers.region, offer.region),
          eq(affiliateOffers.storeName, offer.storeName),
          eq(affiliateOffers.affiliateUrl, offer.affiliateUrl),
        ),
      )
      .limit(1);
    const current = matches[0];
    const values = {
      productType: offer.productType,
      productSlug: offer.productSlug,
      region: offer.region,
      storeName: offer.storeName,
      affiliateUrl: offer.affiliateUrl,
      couponCode: offer.couponCode ?? null,
      priceAmount: offer.priceAmount ?? null,
      currency: offer.currency ?? null,
      priority: offer.priority ?? 100,
      isActive: offer.isActive ?? true,
    };
    if (!current) {
      await db.insert(affiliateOffers).values(values);
    } else {
      await db
        .update(affiliateOffers)
        .set({ ...values, updatedAt: new Date() })
        .where(eq(affiliateOffers.id, current.id));
    }
  }
}

export async function applyIndiaGlasspadSeed(
  manifest: IndiaGlasspadManifest,
): Promise<IndiaGlasspadSeedResult> {
  return withCatalogTransaction(async () => {
    const plan = await planIndiaGlasspadSeed(manifest);

    for (const row of manifest.glasspads) {
      const current = await loadGlasspad(row.slug);
      if (current?.status === "published") continue;
      const data = mousepadSchema.parse(row.data);
      if (!current) {
        await db
          .insert(glasspads)
          .values({
            id: row.id,
            slug: row.slug,
            brand: row.brand,
            name: row.name,
            status: "draft",
            data,
          })
          .onConflictDoNothing();
      } else {
        await db
          .update(glasspads)
          .set({
            brand: row.brand,
            name: row.name,
            status: "draft",
            data,
            updatedAt: new Date(),
          })
          .where(eq(glasspads.id, current.id));
      }
    }

    for (const update of manifest.existingUpdates) {
      const current = await loadGlasspad(update.slug);
      if (!current) continue;
      const data = applyExistingGlasspadIndiaUpdate(
        mousepadSchema.parse(current.data),
        update,
      );
      await db
        .update(glasspads)
        .set({ data, updatedAt: new Date() })
        .where(eq(glasspads.id, current.id));
    }

    if (!plan.affiliateSkippedMissingTable) {
      await upsertAffiliateOffers(manifest);
    }

    return { ...plan, applied: true };
  });
}
