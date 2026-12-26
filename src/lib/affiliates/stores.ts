import type { AffiliateRegion } from "./types";

export type AffiliateStoreCurrency = "INR" | "USD" | "GBP" | "EUR" | "CAD" | "JPY";

export type AffiliateStorePreset = {
  storeName: string;
  region: AffiliateRegion;
  currency: AffiliateStoreCurrency;
  affiliateParamName: string;
};

export const AFFILIATE_STORE_PRESETS: readonly AffiliateStorePreset[] = [
  { storeName: "Headphone Zone", region: "IN", currency: "INR", affiliateParamName: "ref" },
  { storeName: "Concept Kart", region: "IN", currency: "INR", affiliateParamName: "ref" },
  { storeName: "The Audio Store", region: "IN", currency: "INR", affiliateParamName: "ref" },
  { storeName: "GenesisPC", region: "IN", currency: "INR", affiliateParamName: "ref" },
  { storeName: "Neomacro", region: "IN", currency: "INR", affiliateParamName: "ref" },
  { storeName: "Meckeys", region: "IN", currency: "INR", affiliateParamName: "ref" },
  { storeName: "Amazon India", region: "IN", currency: "INR", affiliateParamName: "tag" },
  { storeName: "Linsoul", region: "GLOBAL", currency: "USD", affiliateParamName: "ref" },
  { storeName: "HiFiGo", region: "GLOBAL", currency: "USD", affiliateParamName: "ref" },
  { storeName: "ShenZhenAudio", region: "GLOBAL", currency: "USD", affiliateParamName: "ref" },
  { storeName: "Logitech G", region: "GLOBAL", currency: "USD", affiliateParamName: "irclickid" },
  { storeName: "Razer", region: "GLOBAL", currency: "USD", affiliateParamName: "irclickid" },
  { storeName: "Amazon US", region: "US", currency: "USD", affiliateParamName: "tag" },
  { storeName: "Amazon UK", region: "UK", currency: "GBP", affiliateParamName: "tag" },
  { storeName: "Amazon DE", region: "EU", currency: "EUR", affiliateParamName: "tag" },
  { storeName: "Amazon CA", region: "CA", currency: "CAD", affiliateParamName: "tag" },
  { storeName: "Lethal Gaming Gear", region: "US", currency: "USD", affiliateParamName: "ref" },
  { storeName: "MaxGaming", region: "EU", currency: "EUR", affiliateParamName: "ref" },
  { storeName: "Wallhack", region: "US", currency: "USD", affiliateParamName: "ref" },
  { storeName: "Wallhack EU", region: "EU", currency: "EUR", affiliateParamName: "ref" },
  { storeName: "Pulsar", region: "US", currency: "USD", affiliateParamName: "ref" },
  { storeName: "Pulsar EU", region: "EU", currency: "EUR", affiliateParamName: "ref" },
  { storeName: "Artisan", region: "GLOBAL", currency: "JPY", affiliateParamName: "ref" },
  { storeName: "X-raypad", region: "GLOBAL", currency: "USD", affiliateParamName: "ref" },
  { storeName: "TRUTHEAR", region: "GLOBAL", currency: "USD", affiliateParamName: "ref" },
] as const;

export function getAffiliateStorePreset(storeName: string) {
  const needle = storeName.trim().toLowerCase();
  return AFFILIATE_STORE_PRESETS.find(
    (preset) => preset.storeName.toLowerCase() === needle,
  );
}
