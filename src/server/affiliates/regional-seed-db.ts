import { and, eq, sql } from "drizzle-orm";

import { db, withCatalogTransaction } from "@/db";
import {
  affiliateOffers,
  affiliateStoreSettings,
  glasspads,
  iems,
  mousepads,
  mouseSkates,
} from "@/db/schema";
import { isMissingRelationError } from "./repo";
import type { RegionalAffiliateManifest } from "./regional-seed";

export type RegionalAffiliateSeedPlan = {
  storeInserts: number;
  storeUpdates: number;
  offerInserts: number;
  offerUpdates: number;
  skippedMissingProduct: string[];
  skippedUnpublished: string[];
  skippedMissingTable: boolean;
};

async function affiliateTablesReady() {
  try {
    const rows = await db.execute<{ offers: string | null; stores: string | null }>(
      sql`select to_regclass('public.affiliate_offers') as offers, to_regclass('public.affiliate_store_settings') as stores`,
    );
    return Boolean(rows[0]?.offers && rows[0]?.stores);
  } catch (error) {
    if (isMissingRelationError(error)) return false;
    throw error;
  }
}

async function publishedProductKeys() {
  const keys = new Set<string>();
  const unpublished = new Set<string>();

  for (const row of await db.select({ slug: iems.slug, status: iems.status }).from(iems)) {
    const key = `iem/${row.slug}`;
    if (row.status === "published") keys.add(key);
    else unpublished.add(key);
  }
  for (const row of await db
    .select({ slug: mousepads.slug, status: mousepads.status })
    .from(mousepads)) {
    const key = `mousepad/${row.slug}`;
    if (row.status === "published") keys.add(key);
    else unpublished.add(key);
  }
  for (const row of await db
    .select({ slug: glasspads.slug, status: glasspads.status })
    .from(glasspads)) {
    const key = `mousepad/${row.slug}`;
    if (row.status === "published") keys.add(key);
    else unpublished.add(key);
  }
  for (const row of await db
    .select({ slug: mouseSkates.slug, status: mouseSkates.status })
    .from(mouseSkates)) {
    const key = `skate/${row.slug}`;
    if (row.status === "published") keys.add(key);
    else unpublished.add(key);
  }

  return { published: keys, unpublished };
}

function offerKey(offer: {
  productType: string;
  productSlug: string;
  region: string;
  storeName: string;
}) {
  return `${offer.productType}/${offer.productSlug}/${offer.region}/${offer.storeName}`;
}

export async function planRegionalAffiliateSeed(
  manifest: RegionalAffiliateManifest,
): Promise<RegionalAffiliateSeedPlan> {
  if (!(await affiliateTablesReady())) {
    return {
      storeInserts: 0,
      storeUpdates: 0,
      offerInserts: 0,
      offerUpdates: 0,
      skippedMissingProduct: [],
      skippedUnpublished: [],
      skippedMissingTable: true,
    };
  }

  try {
    return await planRegionalAffiliateSeedReady(manifest);
  } catch (error) {
    if (isMissingRelationError(error)) {
      return {
        storeInserts: 0,
        storeUpdates: 0,
        offerInserts: 0,
        offerUpdates: 0,
        skippedMissingProduct: [],
        skippedUnpublished: [],
        skippedMissingTable: true,
      };
    }
    throw error;
  }
}

async function planRegionalAffiliateSeedReady(
  manifest: RegionalAffiliateManifest,
): Promise<RegionalAffiliateSeedPlan> {
  const { published, unpublished } = await publishedProductKeys();
  const existingStores = await db.select().from(affiliateStoreSettings);
  const existingOffers = await db.select().from(affiliateOffers);
  const storeNames = new Set(existingStores.map((row) => row.storeName));
  const offerKeys = new Set(existingOffers.map((row) => offerKey(row)));

  let storeInserts = 0;
  let storeUpdates = 0;
  for (const store of manifest.storeSettings) {
    if (storeNames.has(store.storeName)) storeUpdates += 1;
    else storeInserts += 1;
  }

  const skippedMissingProduct: string[] = [];
  const skippedUnpublished: string[] = [];
  let offerInserts = 0;
  let offerUpdates = 0;
  const seenSkip = new Set<string>();

  for (const offer of manifest.affiliateOffers) {
    const productKey = `${offer.productType}/${offer.productSlug}`;
    if (!published.has(productKey)) {
      if (!seenSkip.has(productKey)) {
        seenSkip.add(productKey);
        if (unpublished.has(productKey)) skippedUnpublished.push(productKey);
        else skippedMissingProduct.push(productKey);
      }
      continue;
    }
    if (offerKeys.has(offerKey(offer))) offerUpdates += 1;
    else offerInserts += 1;
  }

  return {
    storeInserts,
    storeUpdates,
    offerInserts,
    offerUpdates,
    skippedMissingProduct,
    skippedUnpublished,
    skippedMissingTable: false,
  };
}

export async function applyRegionalAffiliateSeed(manifest: RegionalAffiliateManifest) {
  try {
    return await withCatalogTransaction(async () => {
      const plan = await planRegionalAffiliateSeed(manifest);
      if (plan.skippedMissingTable) return { ...plan, applied: false };

      const { published } = await publishedProductKeys();

      for (const store of manifest.storeSettings) {
        const current = (
          await db
            .select()
            .from(affiliateStoreSettings)
            .where(eq(affiliateStoreSettings.storeName, store.storeName))
            .limit(1)
        )[0];
        if (!current) {
          await db.insert(affiliateStoreSettings).values({
            storeName: store.storeName,
            region: store.region,
            currency: store.currency,
            affiliateParamName: store.affiliateParamName,
            affiliateParamValue: null,
            defaultCouponCode: null,
          });
          continue;
        }
        await db
          .update(affiliateStoreSettings)
          .set({
            region: store.region,
            currency: store.currency,
            affiliateParamName: current.affiliateParamName || store.affiliateParamName,
            updatedAt: new Date(),
          })
          .where(eq(affiliateStoreSettings.storeName, store.storeName));
      }

      for (const offer of manifest.affiliateOffers) {
        const productKey = `${offer.productType}/${offer.productSlug}`;
        if (!published.has(productKey)) continue;
        const current = (
          await db
            .select()
            .from(affiliateOffers)
            .where(
              and(
                eq(affiliateOffers.productType, offer.productType),
                eq(affiliateOffers.productSlug, offer.productSlug),
                eq(affiliateOffers.region, offer.region),
                eq(affiliateOffers.storeName, offer.storeName),
              ),
            )
            .limit(1)
        )[0];
        const values = {
          productType: offer.productType,
          productSlug: offer.productSlug,
          region: offer.region,
          storeName: offer.storeName,
          affiliateUrl: offer.affiliateUrl,
          couponCode: offer.couponCode ?? current?.couponCode ?? null,
          priceAmount: offer.priceAmount ?? current?.priceAmount ?? null,
          currency: offer.currency ?? current?.currency ?? null,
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

      return { ...plan, applied: true };
    });
  } catch (error) {
    if (isMissingRelationError(error)) {
      return {
        storeInserts: 0,
        storeUpdates: 0,
        offerInserts: 0,
        offerUpdates: 0,
        skippedMissingProduct: [],
        skippedUnpublished: [],
        skippedMissingTable: true,
        applied: false,
      };
    }
    throw error;
  }
}
