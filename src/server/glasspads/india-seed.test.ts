import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { listings } from "@/lib/pricing/listings";
import { mousepadSchema } from "@/schemas/mousepad";

import {
  applyExistingGlasspadIndiaUpdate,
  INDIA_GLASSPAD_MANIFEST_PATH,
  validateIndiaGlasspadManifest,
} from "./india-seed";

const manifest = JSON.parse(
  readFileSync(path.resolve(INDIA_GLASSPAD_MANIFEST_PATH), "utf8"),
) as unknown;

describe("India glasspad seed manifest", () => {
  it("validates 21 new draft glasspads without duplicating the existing catalog", () => {
    const result = validateIndiaGlasspadManifest(manifest);
    expect(result.errors).toEqual([]);
    expect(result.ok).toBe(true);
    expect(result.manifest?.glasspads).toHaveLength(21);
    expect(result.manifest?.existingGlasspadSlugs).toHaveLength(12);
    expect(
      result.manifest?.glasspads.every((row) => row.status === "draft"),
    ).toBe(true);
    expect(
      result.manifest?.glasspads.every(
        (row) => row.data.images.main === "/product-placeholder.svg",
      ),
    ).toBe(true);
  });

  it("keeps Yuki Aim Demon1 as a distinct edition from Monokuro", () => {
    const result = validateIndiaGlasspadManifest(manifest);
    const demon1 = result.manifest?.glasspads.find(
      (row) => row.slug === "yuki-aim-demon1",
    );
    expect(demon1?.name).toBe("Demon1");
    expect(demon1?.data.series).toBe("Yuki Aim x Demon1 Limited");
    expect(result.manifest?.existingGlasspadSlugs).toContain("yuki-aim-monokuro");
    expect(demon1?.slug).not.toBe("yuki-aim-monokuro");
  });

  it("seeds India affiliate offers as mousepad/IN rows", () => {
    const result = validateIndiaGlasspadManifest(manifest);
    expect(result.manifest?.affiliateOffers.length).toBeGreaterThanOrEqual(23);
    expect(
      result.manifest?.affiliateOffers.some(
        (offer) => offer.productSlug === "xraypad-nod-cr-x1" && offer.priceAmount === 10599,
      ),
    ).toBe(true);
    expect(
      result.manifest?.affiliateOffers.every(
        (offer) => offer.productType === "mousepad" && offer.region === "IN",
      ),
    ).toBe(true);
  });

  it("patches existing NOD glasspads to the verified NMPC India listing", () => {
    const current = mousepadSchema.parse({
      ...resultData(),
      slug: "xraypad-nod-cr-x1",
      id: "xraypad-nod-cr-x1",
      brand: "Xraypad",
      name: "NOD CR-X1",
    });
    const updated = applyExistingGlasspadIndiaUpdate(current, {
      slug: "xraypad-nod-cr-x1",
      priceInr: 10599,
      india: "available",
      storeName: "NMPC India",
      listingStore: "NMPC",
      url: "https://www.nmpc.in/products/x-raypad-nod-2mm-slim-glass-mousepad-control-or-speed-edition",
      notes: "NMPC India listed the NOD 2mm Slim CR/SP editions at Rs. 10,599 (in stock) on 25 Dec 2026.",
      variant: "CR (Control)",
    });
    expect(updated.availability.india).toBe("available");
    expect(updated.price.inr).toBe(10599);
    expect(updated.availability.stores).toContain("NMPC India");
  });

  it("adds dated India listings for the new glasspads and NOD restock", () => {
    expect(listings["pad/tekkusai-kohaku"]?.[0]).toEqual([
      "IN",
      "NMPC",
      5999,
      "https://www.nmpc.in/products/kohaku-by-tekkusai",
      "",
      true,
    ]);
    expect(listings["pad/xraypad-nod-cr-x1"]?.some((row) => row[1] === "NMPC" && row[2] === 10599)).toBe(true);
    expect(listings["pad/xraypad-nod-sp-x1"]?.some((row) => row[1] === "NMPC" && row[2] === 10599)).toBe(true);
    expect(listings["pad/yuki-aim-demon1"]?.[0]?.[2]).toBe(11999);
    expect(
      listings["pad/asus-rog-moonstone-ace-l"]?.some(
        (row) => row[1] === "PrimeABGB" && row[2] === 6300,
      ),
    ).toBe(true);
    expect(
      listings["pad/razer-atlas"]?.some((row) => row[1] === "EliteHubs" && row[2] === 9598),
    ).toBe(true);
    expect(
      listings["pad/razer-atlas"]?.some((row) => row[1] === "Amazon India"),
    ).toBe(false);
  });
});

function resultData() {
  const result = validateIndiaGlasspadManifest(manifest);
  const sample = result.manifest?.glasspads[0]?.data;
  if (!sample) throw new Error("Seed manifest failed validation.");
  return sample;
}
