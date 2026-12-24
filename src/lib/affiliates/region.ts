import type { AffiliateRegion, PublicAffiliateOffer } from "./types";

export function preferredAffiliateRegion(country: string | null | undefined): AffiliateRegion {
  // Unknown country keeps FragBasic's India-first default until geo detection resolves.
  return !country || country === "IN" ? "IN" : "GLOBAL";
}

function compareOffers(a: PublicAffiliateOffer, b: PublicAffiliateOffer) {
  return a.priority - b.priority || a.storeName.localeCompare(b.storeName);
}

export function sortOffersForVisitor(
  offers: readonly PublicAffiliateOffer[],
  country: string | null | undefined,
): PublicAffiliateOffer[] {
  const preferred = preferredAffiliateRegion(country ?? "IN");
  return [...offers].sort((a, b) => {
    const aRank = a.region === preferred ? 0 : 1;
    const bRank = b.region === preferred ? 0 : 1;
    return aRank - bRank || compareOffers(a, b);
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
  try {
    return new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", {
      style: "currency",
      currency,
      currencyDisplay: "code",
      minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount}`;
  }
}
