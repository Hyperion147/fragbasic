import { describe, expect, it } from "vitest";
import { GET } from "@/app/api/country/route";
import {
  getPrice,
  storeLinks,
  indiaPrice,
  indiaPriceNote,
  indiaOffer,
  catalogOffer,
  medianInr,
} from "./prices";

describe("store prices", () => {
  it("matches the precise product and market, without currency conversion", () => {
    const key = "pad/artisan-zero-soft";
    expect(getPrice(key, "IN")).toMatchObject({
      amount: 5700,
      currency: "INR",
      store: "Median across 2 Indian stores",
    });
    expect(getPrice(key, "US")).toMatchObject({
      amount: 56.99,
      currency: "USD",
      store: "JP Gaming",
    });
    expect(getPrice(key, "AU")).toMatchObject({
      amount: 99.95,
      currency: "AUD",
    });
    expect(getPrice(key, "DE")?.label).toContain("US reference");
    expect(getPrice("iem/artisan-zero-soft", "IN")).toBeUndefined();
  });

  it("distinguishes global prices, sold out variants and missing data", () => {
    expect(getPrice("iem/7hz-salnotes-zero", "US")?.label).toContain("Global");
    expect(getPrice("iem/7hz-salnotes-zero", "IN")?.amount).toBe(1879);
    expect(getPrice("pad/esptiger-wuxiang-pioneer", "IN")?.label).toContain(
      "sold out",
    );
    expect(getPrice("pad/missing", "IN")).toBeUndefined();
    expect(indiaPrice("pad/missing", 0)).toBeUndefined();
    expect(indiaPrice("pad/artisan-zero-soft", 5500)).toBe(5700);
  });

  it("resolves missing store addresses without dead anchors or unsafe URLs", () => {
    const links = storeLinks("iem/7hz-salnotes-zero", [
      { label: "Amazon.in" },
      { label: "Concept Kart" },
      { label: "Bad", url: "javascript:alert(1)" },
    ]);
    expect(links.map((s) => s.label)).toEqual(
      expect.arrayContaining(["Concept Kart", "Headphone Zone", "Linsoul"]),
    );
    expect(links.every((s) => s.url.startsWith("https://"))).toBe(true);
    expect(storeLinks("iem/new", [{ label: "Missing" }])).toEqual([]);
  });

  it("does not share country responses across visitors", async () => {
    for (const [header, expected] of [
      ["IN", "IN"],
      ["us", "US"],
      ["", ""],
      ["invalid", ""],
    ]) {
      const response = GET(
        new Request("https://fragbasic.com/api/country", {
          headers: { "x-vercel-ip-country": header },
        }),
      );
      expect(response.headers.get("cache-control")).toContain("no-store");
      expect(await response.text()).toBe(expected);
    }
  });
});

it("keeps all five affected IEMs connected to product pages", () => {
  for (const slug of [
    "7hz-salnotes-zero",
    "moondrop-chu-ii",
    "simgot-ew200",
    "tangzu-waner-sg",
    "truthear-zero-red",
  ]) {
    const links = storeLinks(`iem/${slug}`);
    expect(links.length).toBeGreaterThanOrEqual(2);
    for (const { url } of links)
      expect(new URL(url).pathname).toMatch(/^\/products\/.+/);
    expect(links.find((item) => item.label === "Concept Kart")?.url).toContain(
      "conceptkart.com/products/",
    );
  }
});

it("uses the lowest available local listing for non-India markets", () => {
  expect(getPrice("skate/xraypad-obsidian-air-dots", "US")?.url).toMatch(/obsidian-air-mouse-skates-universal-dots$/);
  expect(getPrice("pad/lgg-jupiter-pro-soft", "IN")?.label).toContain("sold out");
});

describe("India median pricing", () => {
  it("computes odd and even medians and rounds to the nearest rupee", () => {
    expect(medianInr([5749])).toBe(5749);
    expect(medianInr([4999, 5749, 5800])).toBe(5749);
    expect(medianInr([6300, 9399])).toBe(7850);
    expect(medianInr([4990, 5999])).toBe(5495);
    expect(medianInr([5699, 5700])).toBe(5700);
  });

  it("uses the median of in-stock specialty listings and ignores sold-out rows", () => {
    expect(indiaPrice("iem/simgot-ew200")).toBe(5115);
    expect(getPrice("iem/simgot-ew200", "IN")).toMatchObject({
      amount: 5115,
      store: "Median across 2 Indian stores",
    });
    expect(indiaPrice("iem/truthear-hexa")).toBe(9100);
    expect(indiaPrice("iem/kefine-klean")).toBe(4060);
    expect(indiaPrice("pad/atk-crimson")).toBe(5749);
    expect(indiaPriceNote("pad/artisan-zero-soft")).toMatch(
      /Median across 2 Indian stores is INR\s5,700/,
    );
    expect(indiaOffer("pad/asus-rog-moonstone-ace-l")).toEqual({
      price: 7850,
      availability: "InStock",
    });
  });

  it("falls back to sold-out specialty listings when none are in stock", () => {
    expect(indiaPrice("iem/truthear-zero-red")).toBe(5495);
    expect(getPrice("iem/truthear-zero-red", "IN")?.label).toContain("sold out");
    expect(indiaPrice("pad/lgg-jupiter-pro-soft")).toBe(5000);
    expect(indiaPriceNote("iem/truthear-zero-red")).toContain(
      "Those listings were sold out.",
    );
  });

  it("excludes inflated Amazon outliers when specialty-store listings exist", () => {
    expect(indiaPrice("pad/razer-atlas")).toBe(9845);
    expect(getPrice("pad/razer-atlas", "IN")).toMatchObject({
      amount: 9845,
      store: "Median across 6 Indian stores",
    });
    expect(getPrice("pad/razer-atlas", "IN")?.label).toContain("sold out");
    expect(storeLinks("pad/razer-atlas").map((store) => store.label)).not.toContain(
      "Amazon India",
    );
  });

  it("keeps Amazon India when no specialty store carries the product or Amazon is cheaper", () => {
    expect(indiaPrice("pad/corsair-mm-glass-large")).toBe(11948);
    expect(getPrice("pad/corsair-mm-glass-large", "IN")?.store).toBe("Amazon India");
    expect(indiaPrice("pad/razer-atlas-pro")).toBe(14388);
    expect(getPrice("pad/razer-atlas-pro", "IN")?.store).toBe("Amazon India");
  });
});

describe("catalogOffer", () => {
  it("keeps a verified India listing in INR", () => {
    expect(catalogOffer("pad/asus-rog-moonstone-ace-l")).toEqual({
      price: 7850,
      priceCurrency: "INR",
      availability: "InStock",
    });
  });

  it("uses the displayed US reference price when India has no listing", () => {
    expect(catalogOffer("pad/wallhack-sp-005")).toEqual({
      price: 129.99,
      priceCurrency: "USD",
      availability: "InStock",
    });
    expect(catalogOffer("skate/corepad-skatez-ctrl")).toEqual({
      price: 9.99,
      priceCurrency: "USD",
      availability: "InStock",
    });
  });

  it("falls back to a catalog estimate only when no listing exists", () => {
    expect(catalogOffer("pad/glidex-nebula", { inr: 2999 })).toEqual({
      price: 2999,
      priceCurrency: "INR",
    });
    expect(catalogOffer("pad/missing")).toEqual({});
  });
});
