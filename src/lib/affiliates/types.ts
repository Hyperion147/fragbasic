export const AFFILIATE_PRODUCT_TYPES = ["iem", "mousepad", "glasspad", "skate"] as const;
export const AFFILIATE_REGIONS = ["IN", "US", "UK", "EU", "CA", "GLOBAL"] as const;

export type AffiliateProductType = (typeof AFFILIATE_PRODUCT_TYPES)[number];
export type AffiliateRegion = (typeof AFFILIATE_REGIONS)[number];

export function padAffiliateProductType(category: string): "mousepad" | "glasspad" {
  return category === "glass" ? "glasspad" : "mousepad";
}

export type PublicAffiliateOffer = {
  id: string;
  productType: AffiliateProductType;
  productSlug: string;
  region: AffiliateRegion;
  storeName: string;
  couponCode: string | null;
  priceAmount: number | null;
  currency: string | null;
  priority: number;
};

export type AffiliateOfferMap = Record<string, PublicAffiliateOffer[]>;

export function affiliateProductKey(
  productType: AffiliateProductType,
  productSlug: string,
) {
  return `${productType}/${productSlug}`;
}
