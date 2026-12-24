import { describe, expect, it } from "vitest";

import {
  catalogImageUrl,
  catalogPriceLabel,
  catalogRowCountLabel,
  catalogSearchText,
  catalogSpecLabel,
  catalogUpdatedAt,
  cloneCatalogData,
  uniqueCopySlug,
} from "./catalog-display";

describe("CMS catalog display helpers", () => {
  it("reads image, price, and spec summaries from catalog payloads", () => {
    const data = {
      category: "control",
      surface: "cloth",
      feel: { speed: 4, control: 8 },
      price: { inr: 2499, usd: 30 },
      images: { main: "/pads/zero.webp" },
    };

    expect(catalogImageUrl(data)).toBe("/pads/zero.webp");
    expect(catalogPriceLabel(data)).toBe("INR 2499");
    expect(catalogSpecLabel(data)).toContain("control");
    expect(catalogSearchText({ id: "1", slug: "zero", status: "published", brand: "Artisan", name: "Zero", data })).toContain("artisan");
  });

  it("builds unique copy slugs and cloned draft payloads", () => {
    expect(uniqueCopySlug("zero", ["zero", "zero-copy"])).toBe("zero-copy-2");
    expect(cloneCatalogData({ id: "zero", slug: "zero", name: "Zero" }, "zero-copy")).toEqual({
      id: "zero-copy",
      slug: "zero-copy",
      name: "Zero Copy",
    });
  });

  it("prefers row timestamps and falls back to payload dates", () => {
    expect(catalogUpdatedAt({ updatedAt: "2026-12-01T00:00:00.000Z" })).toBe(
      "2026-12-01T00:00:00.000Z",
    );
    expect(catalogUpdatedAt({ data: { updatedAt: "2026-11-01" } })).toBe("2026-11-01");
    expect(catalogRowCountLabel(1)).toBe("1 row from the database");
  });
});
