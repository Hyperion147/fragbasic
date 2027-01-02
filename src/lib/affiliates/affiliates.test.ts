import { describe, expect, it } from "vitest";
import { parseAffiliateOfferCsv } from "./csv";
import { pickPreferredOffer, sortOffersForVisitor, visitorAffiliateRegions } from "./region";
import { getAffiliateStorePreset } from "./stores";
import { padAffiliateProductType, type PublicAffiliateOffer } from "./types";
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
  {
    id: "3",
    productType: "iem",
    productSlug: "test-iem",
    region: "US",
    storeName: "Amazon US",
    couponCode: null,
    priceAmount: 22,
    currency: "USD",
    priority: 15,
  },
  {
    id: "4",
    productType: "iem",
    productSlug: "test-iem",
    region: "UK",
    storeName: "Amazon UK",
    couponCode: null,
    priceAmount: 19,
    currency: "GBP",
    priority: 15,
  },
  {
    id: "5",
    productType: "iem",
    productSlug: "test-iem",
    region: "EU",
    storeName: "Amazon DE",
    couponCode: null,
    priceAmount: 21,
    currency: "EUR",
    priority: 15,
  },
  {
    id: "6",
    productType: "iem",
    productSlug: "test-iem",
    region: "CA",
    storeName: "Amazon CA",
    couponCode: null,
    priceAmount: 28,
    currency: "CAD",
    priority: 15,
  },
];

describe("affiliate helpers", () => {
  it("accepts only https affiliate URLs", () => {
    expect(safeAffiliateUrl("https://www.headphonezone.in/x")).toBe("https://www.headphonezone.in/x");
    expect(safeAffiliateUrl("http://example.com")).toBeUndefined();
    expect(safeAffiliateUrl("javascript:alert(1)")).toBeUndefined();
    expect(safeAffiliateUrl("https://user:pass@example.com")).toBeUndefined();
  });

  it("keeps India Where to Buy on IN and GLOBAL offers only", () => {
    expect(sortOffersForVisitor(offers, "IN").map((offer) => offer.storeName)).toEqual([
      "Headphone Zone",
      "Linsoul",
    ]);
    expect(pickPreferredOffer(offers, "")?.storeName).toBe("Headphone Zone");
    expect(visitorAffiliateRegions("IN")).toEqual(["IN", "GLOBAL"]);
  });

  it("prioritizes US, UK, EU, and Canada stores and falls back to GLOBAL", () => {
    expect(sortOffersForVisitor(offers, "US").map((offer) => offer.storeName)).toEqual([
      "Amazon US",
      "Linsoul",
    ]);
    expect(pickPreferredOffer(offers, "GB")?.storeName).toBe("Amazon UK");
    expect(sortOffersForVisitor(offers, "DE").map((offer) => offer.storeName)).toEqual([
      "Amazon DE",
      "Linsoul",
    ]);
    expect(sortOffersForVisitor(offers, "CA").map((offer) => offer.storeName)).toEqual([
      "Amazon CA",
      "Amazon US",
      "Linsoul",
    ]);
    expect(pickPreferredOffer(offers, "AU")?.storeName).toBe("Linsoul");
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
    expect(getAffiliateStorePreset("Amazon US")).toMatchObject({
      region: "US",
      currency: "USD",
      affiliateParamName: "tag",
    });
    expect(getAffiliateStorePreset("MaxGaming")).toMatchObject({ region: "EU", currency: "EUR" });
    expect(getAffiliateStorePreset("Amazon UK")).toMatchObject({ region: "UK", currency: "GBP" });
  });

  it("parses regional CSV rows for US and EU stores", () => {
    const parsed = parseAffiliateOfferCsv(
      "productType,productSlug,region,storeName,affiliateUrl\niem,test-iem,US,Amazon US,https://www.amazon.com/s?k=test\n",
    );
    expect(parsed.errors).toEqual([]);
    expect(parsed.offers[0]).toMatchObject({ region: "US", storeName: "Amazon US" });
  });

  it("distinguishes glasspad and mousepad affiliate product types", () => {
    expect(padAffiliateProductType("glass")).toBe("glasspad");
    expect(padAffiliateProductType("control")).toBe("mousepad");
    expect(padAffiliateProductType("speed")).toBe("mousepad");

    const parsed = parseAffiliateOfferCsv(
      "productType,productSlug,region,storeName,affiliateUrl\nglasspad,wallhack-sp-005,US,MaxGaming,https://us.maxgaming.com/sp-005\n",
    );
    expect(parsed.errors).toEqual([]);
    expect(parsed.offers[0]).toMatchObject({
      productType: "glasspad",
      productSlug: "wallhack-sp-005",
    });
  });
});
