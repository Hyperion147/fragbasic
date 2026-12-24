import { describe, expect, it } from "vitest";
import { parseAffiliateOfferCsv } from "./csv";
import { pickPreferredOffer, sortOffersForVisitor } from "./region";
import { getAffiliateStorePreset } from "./stores";
import type { PublicAffiliateOffer } from "./types";
import {
  applyAffiliateQueryParam,
  safeAffiliateUrl,
  safeRelativeSourcePath,
  visitorCountryFromHeaders,
} from "./urls";

const offers: PublicAffiliateOffer[] = [
  {
    id: "1",
    productType: "iem",
    productSlug: "test-iem",
    region: "GLOBAL",
    storeName: "Linsoul",
    couponCode: null,
    priceAmount: 20,
    currency: "USD",
    priority: 20,
  },
  {
    id: "2",
    productType: "iem",
    productSlug: "test-iem",
    region: "IN",
    storeName: "Headphone Zone",
    couponCode: "FRAG",
    priceAmount: 1999,
    currency: "INR",
    priority: 10,
  },
];

describe("affiliate helpers", () => {
  it("accepts only https affiliate URLs", () => {
    expect(safeAffiliateUrl("https://www.headphonezone.in/x")).toBe("https://www.headphonezone.in/x");
    expect(safeAffiliateUrl("http://example.com")).toBeUndefined();
    expect(safeAffiliateUrl("javascript:alert(1)")).toBeUndefined();
    expect(safeAffiliateUrl("https://user:pass@example.com")).toBeUndefined();
  });

  it("sorts India offers first for IN visitors and global offers first otherwise", () => {
    expect(sortOffersForVisitor(offers, "IN").map((offer) => offer.storeName)).toEqual([
      "Headphone Zone",
      "Linsoul",
    ]);
    expect(pickPreferredOffer(offers, "US")?.storeName).toBe("Linsoul");
    expect(pickPreferredOffer(offers, "")?.storeName).toBe("Headphone Zone");
  });

  it("applies a store affiliate tag without dropping https", () => {
    expect(applyAffiliateQueryParam("https://www.amazon.in/dp/B00TEST", "tag", "fragbasic-21")).toBe(
      "https://www.amazon.in/dp/B00TEST?tag=fragbasic-21",
    );
  });

  it("parses bulk CSV rows and reports invalid URLs", () => {
    const parsed = parseAffiliateOfferCsv(
      "productType,productSlug,region,storeName,affiliateUrl,couponCode\niem,test-iem,IN,Headphone Zone,https://www.headphonezone.in/x,FRAG\n",
    );
    expect(parsed.errors).toEqual([]);
    expect(parsed.offers[0]).toMatchObject({
      productType: "iem",
      productSlug: "test-iem",
      storeName: "Headphone Zone",
      couponCode: "FRAG",
    });
    expect(parseAffiliateOfferCsv("iem,test-iem,IN,Store,http://example.com").errors[0]).toMatch(/https/);
  });

  it("keeps source paths relative and country codes two letters", () => {
    expect(safeRelativeSourcePath("/iems/test-iem")).toBe("/iems/test-iem");
    expect(safeRelativeSourcePath("https://evil.example/x")).toBeNull();
    expect(safeRelativeSourcePath("//evil.example")).toBeNull();
    expect(visitorCountryFromHeaders(new Headers({ "x-vercel-ip-country": "in" }))).toBe("IN");
  });

  it("exposes store presets with default region and currency", () => {
    expect(getAffiliateStorePreset("Amazon India")).toMatchObject({
      region: "IN",
      currency: "INR",
      affiliateParamName: "tag",
    });
    expect(getAffiliateStorePreset("Linsoul")).toMatchObject({ region: "GLOBAL", currency: "USD" });
  });
});
