import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import {
  REGIONAL_AFFILIATE_MANIFEST_PATH,
  validateRegionalAffiliateManifest,
} from "./regional-seed";

const manifest = JSON.parse(
  readFileSync(path.resolve(REGIONAL_AFFILIATE_MANIFEST_PATH), "utf8"),
) as unknown;

describe("regional affiliate seed manifest", () => {
  it("validates US/UK/EU/GLOBAL coverage without India offers", () => {
    const result = validateRegionalAffiliateManifest(manifest);
    expect(result.errors).toEqual([]);
    expect(result.ok).toBe(true);
    expect(result.manifest?.affiliateOffers.every((offer) => offer.region !== "IN")).toBe(true);
    expect(result.manifest?.storeSettings.every((store) => store.region !== "IN")).toBe(true);
    expect(result.manifest?.coverage.iems.length).toBeGreaterThanOrEqual(27);
    expect(result.manifest?.coverage.mousepads.length).toBeGreaterThanOrEqual(60);
    expect(result.manifest?.coverage.skates.length).toBeGreaterThanOrEqual(12);
  });

  it("includes the requested international store settings", () => {
    const result = validateRegionalAffiliateManifest(manifest);
    const names = result.manifest?.storeSettings.map((store) => store.storeName) ?? [];
    expect(names).toEqual(
      expect.arrayContaining([
        "Linsoul",
        "HiFiGo",
        "ShenZhenAudio",
        "Amazon US",
        "Amazon UK",
        "Amazon DE",
        "Lethal Gaming Gear",
        "MaxGaming",
        "Wallhack",
        "Artisan",
        "X-raypad",
        "Pulsar",
      ]),
    );
  });

  it("uses the live Artisan Type-99 product page", () => {
    const result = validateRegionalAffiliateManifest(manifest);
    const type99 = result.manifest?.affiliateOffers.filter(
      (offer) =>
        offer.storeName === "Artisan" &&
        (offer.productSlug === "artisan-type-99-mid" ||
          offer.productSlug === "artisan-type-99-soft"),
    );
    expect(type99?.length).toBeGreaterThan(0);
    expect(
      type99?.every(
        (offer) => offer.affiliateUrl === "https://artisan-jp.com/global/fx-type99",
      ),
    ).toBe(true);
  });
});
