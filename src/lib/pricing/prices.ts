import type { Iem } from "@/types/iem";
import { safeExternalUrl } from "@/lib/validation/catalog";
import { checkedOn, listings, type Market, type ProductKey } from "./listings";

const currencies = { IN: "INR", US: "USD", AU: "AUD", Global: "USD" };
const names = { IN: "India", US: "US", AU: "Australia", Global: "Global" };

function money(amount: number, currency: string) {
  return new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", {
    style: "currency",
    currency,
    currencyDisplay: "code",
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  }).format(amount);
}

function listingFor(key: ProductKey, market: string) {
  return listings[key]
    ?.filter(([region]) => region === market)
    .sort(
      (a, b) => Number(b[5] === true) - Number(a[5] === true) || a[2] - b[2],
    )[0];
}

export function indiaPrice(key: ProductKey, estimate?: number) {
  return (
    listingFor(key, "IN")?.[2] ??
    (estimate && estimate > 0 ? estimate : undefined)
  );
}

export function indiaTier(iem: Iem): Iem["priceTier"] {
  const amount = indiaPrice(`iem/${iem.slug}`, iem.buying?.priceInr);
  if (!amount) return iem.priceTier;
  if (amount < 2000) return "under-2000";
  if (amount < 5000) return "under-5000";
  return iem.priceTier === "premium" ? "premium" : "midrange";
}

export function indiaPriceNote(key: ProductKey, estimate?: number) {
  const listing = listingFor(key, "IN");
  if (!listing) {
    return estimate && estimate > 0
      ? `The India catalog estimate is ${money(estimate, "INR")}. Confirm pricing with the seller.`
      : "We have no verified India price yet.";
  }
  const [, store, amount, , variant, available] = listing;
  return `${store} listed ${money(amount, "INR")}${variant ? ` for ${variant}` : ""} on ${checkedOn}.${available === false ? " That variant was sold out." : " Check the listing for current stock."}`;
}

export function indiaOffer(key: ProductKey) {
  const listing = listingFor(key, "IN");
  if (!listing || listing[5] === null) return {};
  return {
    price: listing[2],
    availability: listing[5] ? "InStock" : "OutOfStock",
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
  return { market, currency, amount, store, url, label, detail };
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
