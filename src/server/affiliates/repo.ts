import { and, asc, desc, eq, gte, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  affiliateOffers,
  affiliateStoreSettings,
  outboundClicks,
  type AffiliateOfferRow,
  type NewAffiliateOfferRow,
  type NewAffiliateStoreSettingsRow,
} from "@/db/schema";
import type { AffiliateProductType, PublicAffiliateOffer } from "@/lib/affiliates/types";
import { affiliateProductKey } from "@/lib/affiliates/types";

function toPublicOffer(row: AffiliateOfferRow): PublicAffiliateOffer {
  return {
    id: row.id,
    productType: row.productType,
    productSlug: row.productSlug,
    region: row.region,
    storeName: row.storeName,
    couponCode: row.couponCode,
    priceAmount: row.priceAmount == null ? null : Number(row.priceAmount),
    currency: row.currency,
    priority: row.priority,
  };
}

function errorCode(value: unknown): string | undefined {
  if (!value || typeof value !== "object" || !("code" in value)) return undefined;
  return typeof value.code === "string" ? value.code : undefined;
}

export function isMissingRelationError(err: unknown): boolean {
  if (errorCode(err) === "42P01") return true;
  if (!err || typeof err !== "object" || !("cause" in err)) return false;
  if (errorCode(err.cause) === "42P01") return true;
  return Boolean(
    err.cause &&
      typeof err.cause === "object" &&
      "cause" in err.cause &&
      errorCode(err.cause.cause) === "42P01",
  );
}

async function ignoreMissingRelation<T>(fallback: T, run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (error) {
    if (isMissingRelationError(error)) return fallback;
    throw error;
  }
}

const EMPTY_CLICK_SUMMARY = {
  totals: { "7d": 0, "30d": 0, all: 0 },
  stores: { "7d": [] as Array<{ key: string; clicks: number }>, "30d": [] as Array<{ key: string; clicks: number }>, all: [] as Array<{ key: string; clicks: number }> },
  products: { "7d": [] as Array<{ key: string; clicks: number }>, "30d": [] as Array<{ key: string; clicks: number }>, all: [] as Array<{ key: string; clicks: number }> },
  countries: { "7d": [] as Array<{ key: string; clicks: number }>, "30d": [] as Array<{ key: string; clicks: number }>, all: [] as Array<{ key: string; clicks: number }> },
};

export async function listAffiliateOffers() {
  return ignoreMissingRelation([], () =>
    db
      .select()
      .from(affiliateOffers)
      .orderBy(asc(affiliateOffers.productType), asc(affiliateOffers.productSlug), asc(affiliateOffers.priority), asc(affiliateOffers.storeName)),
  );
}

export async function getAffiliateOfferById(id: string) {
  return ignoreMissingRelation(null, async () => {
    const rows = await db.select().from(affiliateOffers).where(eq(affiliateOffers.id, id)).limit(1);
    return rows[0] ?? null;
  });
}

export async function getActiveAffiliateOfferById(id: string) {
  return ignoreMissingRelation(null, async () => {
    const rows = await db
      .select()
      .from(affiliateOffers)
      .where(and(eq(affiliateOffers.id, id), eq(affiliateOffers.isActive, true)))
      .limit(1);
    return rows[0] ?? null;
  });
}

export async function listActiveOffersForProduct(
  productType: AffiliateProductType,
  productSlug: string,
) {
  return ignoreMissingRelation([] as PublicAffiliateOffer[], async () => {
    const rows = await db
      .select()
      .from(affiliateOffers)
      .where(
        and(
          eq(affiliateOffers.productType, productType),
          eq(affiliateOffers.productSlug, productSlug),
          eq(affiliateOffers.isActive, true),
        ),
      )
      .orderBy(asc(affiliateOffers.priority), asc(affiliateOffers.storeName));
    return rows.map(toPublicOffer);
  });
}

export async function listActiveOffersByTypes(productTypes: readonly AffiliateProductType[]) {
  if (productTypes.length === 0) return {} as Record<string, PublicAffiliateOffer[]>;
  return ignoreMissingRelation({} as Record<string, PublicAffiliateOffer[]>, async () => {
    const rows = await db
      .select()
      .from(affiliateOffers)
      .where(
        and(
          inArray(affiliateOffers.productType, [...productTypes]),
          eq(affiliateOffers.isActive, true),
        ),
      )
      .orderBy(asc(affiliateOffers.priority), asc(affiliateOffers.storeName));
    const grouped: Record<string, PublicAffiliateOffer[]> = {};
    for (const row of rows) {
      const key = affiliateProductKey(row.productType, row.productSlug);
      grouped[key] ??= [];
      grouped[key].push(toPublicOffer(row));
    }
    return grouped;
  });
}

export async function listActiveOffersByType(productType: AffiliateProductType) {
  return listActiveOffersByTypes([productType]);
}

export async function insertAffiliateOffer(row: NewAffiliateOfferRow) {
  return (await db.insert(affiliateOffers).values(row).returning())[0];
}

export async function updateAffiliateOffer(id: string, row: Partial<NewAffiliateOfferRow>) {
  return (
    await db
      .update(affiliateOffers)
      .set({ ...row, updatedAt: new Date() })
      .where(eq(affiliateOffers.id, id))
      .returning()
  )[0] ?? null;
}

export async function deleteAffiliateOffer(id: string) {
  return (await db.delete(affiliateOffers).where(eq(affiliateOffers.id, id)).returning())[0] ?? null;
}

export async function listOffersByStore(storeName: string) {
  return ignoreMissingRelation([], () =>
    db.select().from(affiliateOffers).where(eq(affiliateOffers.storeName, storeName)),
  );
}

export async function insertOutboundClick(row: {
  offerId: string;
  productType: AffiliateOfferRow["productType"];
  productSlug: string;
  storeName: string;
  country: string | null;
  sourcePath: string | null;
}) {
  try {
    await db.insert(outboundClicks).values(row);
  } catch (error) {
    if (isMissingRelationError(error)) return;
    throw error;
  }
}

export async function listStoreSettings() {
  return ignoreMissingRelation([], () =>
    db.select().from(affiliateStoreSettings).orderBy(asc(affiliateStoreSettings.storeName)),
  );
}

export async function getStoreSettings(storeName: string) {
  return ignoreMissingRelation(null, async () => {
    const rows = await db
      .select()
      .from(affiliateStoreSettings)
      .where(eq(affiliateStoreSettings.storeName, storeName))
      .limit(1);
    return rows[0] ?? null;
  });
}

export async function upsertStoreSettings(row: NewAffiliateStoreSettingsRow) {
  return (
    await db
      .insert(affiliateStoreSettings)
      .values(row)
      .onConflictDoUpdate({
        target: affiliateStoreSettings.storeName,
        set: {
          region: row.region,
          currency: row.currency,
          affiliateParamName: row.affiliateParamName,
          affiliateParamValue: row.affiliateParamValue,
          defaultCouponCode: row.defaultCouponCode,
          updatedAt: new Date(),
        },
      })
      .returning()
  )[0];
}

export async function clickCountsByOffer() {
  return ignoreMissingRelation(new Map<string, number>(), async () => {
    const rows = await db
      .select({
        offerId: outboundClicks.offerId,
        clicks: sql<number>`count(*)::int`,
      })
      .from(outboundClicks)
      .groupBy(outboundClicks.offerId);
    return new Map(rows.map((row) => [row.offerId, Number(row.clicks)]));
  });
}

type ClickWindow = "7d" | "30d" | "all";

function windowStart(window: ClickWindow) {
  if (window === "all") return null;
  const days = window === "7d" ? 7 : 30;
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

async function groupedClicks(
  window: ClickWindow,
  column: typeof outboundClicks.storeName | typeof outboundClicks.productSlug | typeof outboundClicks.country,
) {
  const start = windowStart(window);
  const query = db
    .select({
      key: column,
      clicks: sql<number>`count(*)::int`,
    })
    .from(outboundClicks)
    .groupBy(column)
    .orderBy(desc(sql`count(*)`));
  const rows = start ? await query.where(gte(outboundClicks.createdAt, start)) : await query;
  return rows.map((row) => ({ key: row.key ?? "unknown", clicks: Number(row.clicks) }));
}

export async function getClickSummary() {
  return ignoreMissingRelation(EMPTY_CLICK_SUMMARY, () => loadClickSummary());
}

async function loadClickSummary() {
  const windows: ClickWindow[] = ["7d", "30d", "all"];
  const summary = {
    totals: { "7d": 0, "30d": 0, all: 0 },
    stores: { "7d": [] as Array<{ key: string; clicks: number }>, "30d": [] as Array<{ key: string; clicks: number }>, all: [] as Array<{ key: string; clicks: number }> },
    products: { "7d": [] as Array<{ key: string; clicks: number }>, "30d": [] as Array<{ key: string; clicks: number }>, all: [] as Array<{ key: string; clicks: number }> },
    countries: { "7d": [] as Array<{ key: string; clicks: number }>, "30d": [] as Array<{ key: string; clicks: number }>, all: [] as Array<{ key: string; clicks: number }> },
  };

  for (const window of windows) {
    const start = windowStart(window);
    const totalQuery = db.select({ clicks: sql<number>`count(*)::int` }).from(outboundClicks);
    const totalRows = start
      ? await totalQuery.where(gte(outboundClicks.createdAt, start))
      : await totalQuery;
    summary.totals[window] = Number(totalRows[0]?.clicks ?? 0);
    summary.stores[window] = await groupedClicks(window, outboundClicks.storeName);
    const startDate = start;
    const productQuery = db
      .select({
        productType: outboundClicks.productType,
        productSlug: outboundClicks.productSlug,
        clicks: sql<number>`count(*)::int`,
      })
      .from(outboundClicks)
      .groupBy(outboundClicks.productType, outboundClicks.productSlug)
      .orderBy(desc(sql`count(*)`));
    const productRows = startDate
      ? await productQuery.where(gte(outboundClicks.createdAt, startDate))
      : await productQuery;
    summary.products[window] = productRows.map((row) => ({
      key: `${row.productType}/${row.productSlug}`,
      clicks: Number(row.clicks),
    }));
    const countryRows = await groupedClicks(window, outboundClicks.country);
    const india = countryRows.find((row) => row.key === "IN")?.clicks ?? 0;
    const other = countryRows
      .filter((row) => row.key !== "IN")
      .reduce((sum, row) => sum + row.clicks, 0);
    summary.countries[window] = [
      { key: "IN", clicks: india },
      { key: "other", clicks: other },
    ];
  }

  return summary;
}
