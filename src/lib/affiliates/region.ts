import type { AffiliateRegion, PublicAffiliateOffer } from "./types";

const EU_COUNTRIES = new Set([
  "AT",
  "BE",
  "BG",
  "HR",
  "CY",
  "CZ",
  "DK",
  "EE",
  "FI",
  "FR",
  "DE",
  "GR",
  "HU",
  "IE",
  "IT",
  "LV",
  "LT",
  "LU",
  "MT",
  "NL",
  "PL",
  "PT",
  "RO",
  "SK",
  "SI",
  "ES",
  "SE",
  "IS",
  "LI",
  "NO",
  "CH",
]);

const REGION_LABELS: Record<AffiliateRegion, string> = {
  IN: "India",
  US: "United States",
  UK: "United Kingdom",
  EU: "Europe",
  CA: "Canada",
  GLOBAL: "Global",
};

export function affiliateRegionLabel(region: AffiliateRegion) {
  return REGION_LABELS[region];
}

export function visitorAffiliateRegions(
  country: string | null | undefined,
): AffiliateRegion[] {
  // Unknown country keeps FragBasic's India-first default until geo detection resolves.
  if (!country || country === "IN") return ["IN", "GLOBAL"];
  if (country === "US") return ["US", "GLOBAL"];
  if (country === "CA") return ["CA", "US", "GLOBAL"];
  if (country === "GB") return ["UK", "EU", "GLOBAL"];
  if (EU_COUNTRIES.has(country)) return ["EU", "GLOBAL"];
  return ["GLOBAL"];
}

export function preferredAffiliateRegion(country: string | null | undefined): AffiliateRegion {
  return visitorAffiliateRegions(country)[0] ?? "GLOBAL";
}

function compareOffers(a: PublicAffiliateOffer, b: PublicAffiliateOffer) {
  return a.priority - b.priority || a.storeName.localeCompare(b.storeName);
}

export function offersForVisitor(
  offers: readonly PublicAffiliateOffer[],
  country: string | null | undefined,
): PublicAffiliateOffer[] {
  const regions = visitorAffiliateRegions(country);
  const visible = offers.filter((offer) => regions.includes(offer.region));
  if (visible.length > 0) return visible;
  const global = offers.filter((offer) => offer.region === "GLOBAL");
  return global.length > 0 ? global : [...offers];
}

export function sortOffersForVisitor(
  offers: readonly PublicAffiliateOffer[],
  country: string | null | undefined,
): PublicAffiliateOffer[] {
  const regions = visitorAffiliateRegions(country ?? "IN");
  return offersForVisitor(offers, country ?? "IN").sort((a, b) => {
    const aRank = regions.indexOf(a.region);
    const bRank = regions.indexOf(b.region);
    const aScore = aRank === -1 ? regions.length : aRank;
    const bScore = bRank === -1 ? regions.length : bRank;
    return aScore - bScore || compareOffers(a, b);
  });
}

export function pickPreferredOffer(
  offers: readonly PublicAffiliateOffer[],
  country: string | null | undefined,
): PublicAffiliateOffer | undefined {
  return sortOffersForVisitor(offers, country)[0];
}

export function formatOfferPrice(amount: number | null, currency: string | null) {
  if (amount == null || !currency) return null;
  const locale =
    currency === "INR"
      ? "en-IN"
      : currency === "GBP"
        ? "en-GB"
        : currency === "EUR"
          ? "en-IE"
          : currency === "CAD"
            ? "en-CA"
            : currency === "JPY"
              ? "ja-JP"
              : "en-US";
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      currencyDisplay: "code",
      minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount}`;
  }
}
