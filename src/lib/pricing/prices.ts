import type { Iem } from "@/types/iem";
import { safeExternalUrl } from "@/lib/validation/catalog";
import { checkedOn, listings, type Market, type ProductKey } from "./listings";

const currencies = { IN: "INR", US: "USD", AU: "AUD", Global: "USD" };
const names = { IN: "India", US: "US", AU: "Australia", Global: "Global" };

type Listing = NonNullable<(typeof listings)[ProductKey]>[number];

type IndiaResolution = {
  amount: number;
  store: string;
  url: string;
  variant: string;
  inStock: boolean | null;
  listingCount: number;
  kind: "median" | "listing";
};

function money(amount: number, currency: string) {
  return new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", {
    style: "currency",
    currency,
    currencyDisplay: "code",
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  }).format(amount);
}

function isMarketplaceStore(store: string) {
  const name = store.trim().toLowerCase();
  return name.includes("amazon") || name.includes("flipkart");
}

export function medianInr(amounts: number[]) {
  if (!amounts.length) return;
  const sorted = [...amounts].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const value =
    sorted.length % 2 === 1
      ? sorted[mid]
      : (sorted[mid - 1] + sorted[mid]) / 2;
  return Math.round(value);
}

function onePerRetailer(rows: Listing[]) {
  const chosen = new Map<string, Listing>();
  for (const row of rows) {
    const existing = chosen.get(row[1]);
    if (!existing) {
      chosen.set(row[1], row);
      continue;
    }
    // Keep the first catalog-reference listing unless a later row is in stock.
    if (existing[5] !== true && row[5] === true) chosen.set(row[1], row);
  }
  return Array.from(chosen.values());
}

function preferredSpecialtyListings(rows: Listing[]) {
  const specialty = rows.filter((row) => !isMarketplaceStore(row[1]));
  const inStock = specialty.filter((row) => row[5] === true);
  return onePerRetailer(inStock.length ? inStock : specialty);
}

function cheapestMarketplaceListing(rows: Listing[]) {
  return rows
    .filter((row) => isMarketplaceStore(row[1]))
    .sort(
      (a, b) => Number(b[5] === true) - Number(a[5] === true) || a[2] - b[2],
    )[0];
}

function listingResolution(listing: Listing): IndiaResolution {
  return {
    amount: listing[2],
    store: listing[1],
    url: listing[3],
    variant: listing[4],
    inStock: listing[5],
    listingCount: 1,
    kind: "listing",
  };
}

function resolveIndia(key: ProductKey): IndiaResolution | undefined {
  const rows = listings[key]?.filter(([region]) => region === "IN") ?? [];
  if (!rows.length) return;

  const specialty = preferredSpecialtyListings(rows);
  const marketplace = cheapestMarketplaceListing(rows);

  if (specialty.length) {
    const amount = medianInr(specialty.map((row) => row[2]));
    if (amount == null) return;
    const marketplaceCheaper =
      marketplace && marketplace[5] !== false && marketplace[2] < amount;
    if (marketplaceCheaper) return listingResolution(marketplace);

    if (specialty.length === 1) return listingResolution(specialty[0]);

    const representative =
      specialty.find((row) => row[5] === true) ?? specialty[0];
    const inStock = specialty.some((row) => row[5] === true)
      ? true
      : specialty.every((row) => row[5] === false)
        ? false
        : null;
    return {
      amount,
      store: `Median across ${specialty.length} Indian stores`,
      url: representative[3],
      variant: "",
      inStock,
      listingCount: specialty.length,
      kind: "median",
    };
  }

  return marketplace ? listingResolution(marketplace) : undefined;
}

function listingFor(key: ProductKey, market: string) {
  if (market === "IN") {
    const resolved = resolveIndia(key);
    if (!resolved) return;
    return [
      "IN",
      resolved.store,
      resolved.amount,
      resolved.url,
      resolved.variant,
      resolved.inStock,
    ] as Listing;
  }
  return listings[key]
    ?.filter(([region]) => region === market)
    .sort(
      (a, b) => Number(b[5] === true) - Number(a[5] === true) || a[2] - b[2],
    )[0];
}

export function indiaPrice(key: ProductKey, estimate?: number) {
  return (
    resolveIndia(key)?.amount ??
    (estimate && estimate > 0 ? estimate : undefined)
  );
}

export function indiaTier(iem: Pick<Iem, "slug" | "priceTier"> & { buying: Pick<Iem["buying"], "priceInr"> }): Iem["priceTier"] {
  const amount = indiaPrice(`iem/${iem.slug}`, iem.buying?.priceInr);
  if (!amount) return iem.priceTier;
  if (amount < 2000) return "under-2000";
  if (amount < 5000) return "under-5000";
  return iem.priceTier === "premium" ? "premium" : "midrange";
}

export function indiaPriceNote(key: ProductKey, estimate?: number) {
  const resolved = resolveIndia(key);
  if (!resolved) {
    return estimate && estimate > 0
      ? `The India catalog estimate is ${money(estimate, "INR")}. Confirm pricing with the seller.`
      : "We have no verified India price yet.";
  }
  if (resolved.kind === "median") {
    return `Median across ${resolved.listingCount} Indian stores is ${money(resolved.amount, "INR")} on ${checkedOn}.${resolved.inStock === false ? " Those listings were sold out." : " Check the listings for current stock."}`;
  }
  return `${resolved.store} listed ${money(resolved.amount, "INR")}${resolved.variant ? ` for ${resolved.variant}` : ""} on ${checkedOn}.${resolved.inStock === false ? " That variant was sold out." : " Check the listing for current stock."}`;
}

export function indiaOffer(key: ProductKey) {
  const resolved = resolveIndia(key);
  if (!resolved || resolved.inStock === null) return {};
  return {
    price: resolved.amount,
    availability: resolved.inStock ? ("InStock" as const) : ("OutOfStock" as const),
  };
}

export function getPrice(key: ProductKey, country: string) {
  const local = listingFor(key, country);
  // A foreign reference is always labeled. Never imply exchange rates are store prices.
  const fallback: Market[] = ["Global", "US", "IN", "AU"];
  const others = fallback.map((market) => listingFor(key, market));
  const listing =
    local ??
    others.find((item) => item && item[5] !== false) ??
    others.find(Boolean);
  if (!listing) return;
  const [market, store, amount, url, variant, inStock] = listing;
  const currency = currencies[market];
  const context =
    market === "Global"
      ? " · Global"
      : local
        ? ""
        : ` · ${names[market]} reference`;
  const label =
    money(amount, currency) +
    context +
    (inStock === false ? " · sold out" : "");
  const detail = [store, variant, `Checked ${checkedOn}`]
    .filter(Boolean)
    .join(" · ");
  return { market, currency, amount, store, url, label, detail, inStock };
}

type CatalogOffer = {
  price: number;
  priceCurrency: string;
  availability?: "InStock" | "OutOfStock";
};

/**
 * Offer data for Product JSON-LD. Prefer a verified India listing, then the
 * same regional/reference listing the product page can display, then a catalog
 * estimate. Never invents a price.
 */
export function catalogOffer(
  key: ProductKey,
  estimate?: { inr?: number; usd?: number },
): CatalogOffer | Record<string, never> {
  const india = indiaOffer(key);
  if (typeof india.price === "number") {
    return {
      price: india.price,
      priceCurrency: "INR",
      availability: india.availability,
    };
  }

  const listed = getPrice(key, "");
  if (listed) {
    return {
      price: listed.amount,
      priceCurrency: listed.currency,
      ...(listed.inStock === true
        ? { availability: "InStock" as const }
        : listed.inStock === false
          ? { availability: "OutOfStock" as const }
          : {}),
    };
  }

  if (estimate?.inr && estimate.inr > 0) {
    return { price: estimate.inr, priceCurrency: "INR" };
  }
  if (estimate?.usd && estimate.usd > 0) {
    return { price: estimate.usd, priceCurrency: "USD" };
  }
  return {};
}

export function storeLinks(
  key: ProductKey,
  stores: { label: string; url?: string }[] = [],
) {
  const links = new Map<string, string>();
  for (const [, store, , url] of listings[key] ?? []) links.set(store, url);
  for (const store of stores) {
    const url = safeExternalUrl(store.url);
    if (url && !links.has(store.label)) links.set(store.label, url);
  }
  return Array.from(links, ([label, url]) => ({ label, url }));
}

export function estimateLabel(inr?: number, usd?: number) {
  if (inr && inr > 0) return `${money(inr, "INR")} · India estimate`;
  if (usd && usd > 0) return `${money(usd, "USD")} · Global estimate`;
  return "Price unavailable";
}
