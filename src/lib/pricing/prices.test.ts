import { describe, expect, it } from "vitest";
import { GET } from "@/app/api/country/route";
import { getPrice, storeLinks, indiaPrice } from "./prices";

describe("store prices", () => {
  it("matches the precise product and market, without currency conversion", () => {
    const key = "pad/artisan-zero-soft";
    expect(getPrice(key, "IN")).toMatchObject({
      amount: 5699,
      currency: "INR",
      store: "NMPC",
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
    expect(indiaPrice("pad/artisan-zero-soft", 5500)).toBe(5699);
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
        new Request("https://fragbasic.fun/api/country", {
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

it("uses the lowest available local listing for the exact variant", () => {
  expect(getPrice("iem/simgot-ew200", "IN")).toMatchObject({
    amount: 4690,
    store: "Headphone Zone",
  });
  expect(getPrice("pad/lgg-jupiter-pro-soft", "IN")?.label).toContain("sold out");
  expect(getPrice("skate/xraypad-obsidian-air-dots", "US")?.url).toMatch(/obsidian-air-mouse-skates-universal-dots$/);
});
