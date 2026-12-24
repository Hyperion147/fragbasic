import type { AffiliateRegion } from "./types";

export type AffiliateStorePreset = {
  storeName: string;
  region: AffiliateRegion;
  currency: "INR" | "USD";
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
  { storeName: "Logitech G", region: "GLOBAL", currency: "USD", affiliateParamName: "irclickid" },
  { storeName: "Razer", region: "GLOBAL", currency: "USD", affiliateParamName: "irclickid" },
] as const;

export function getAffiliateStorePreset(storeName: string) {
  const needle = storeName.trim().toLowerCase();
  return AFFILIATE_STORE_PRESETS.find(
    (preset) => preset.storeName.toLowerCase() === needle,
  );
}
