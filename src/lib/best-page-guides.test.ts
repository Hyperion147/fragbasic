import { describe, expect, it } from "vitest";

import { bestPageDataSchema } from "@/schemas/best-page";
import {
  EDITORIAL_BEST_PAGES,
  EDITORIAL_BEST_PAGE_SLUGS,
  getEditorialBestPage,
} from "./best-page-guides";

describe("editorial best pages", () => {
  it("defines the four high-intent guides with valid catalog data", () => {
    expect(EDITORIAL_BEST_PAGE_SLUGS).toEqual([
      "cs2-mousepads",
      "mouse-skates",
      "gaming-iems",
      "budget-iems-india",
    ]);

    for (const page of EDITORIAL_BEST_PAGES) {
      const parsed = bestPageDataSchema.safeParse(page);
      expect(parsed.success, parsed.error?.message).toBe(true);
      expect(page.pickSlugs.length).toBeGreaterThan(0);
      expect(page.seoTitle.length).toBeGreaterThanOrEqual(49);
      expect(page.seoTitle.length).toBeLessThanOrEqual(60);
      expect(page.seoDescription.length).toBeGreaterThanOrEqual(140);
      expect(page.seoDescription.length).toBeLessThanOrEqual(155);
      expect(page.faqs.length).toBeGreaterThanOrEqual(4);
    }
  });

  it("keeps CS2, skate, and IEM picks on real catalog slugs", () => {
    expect(getEditorialBestPage("cs2-mousepads")?.pickSlugs.map((pick) => pick.slug)).toEqual([
      "zowie-g-sr-iii",
      "lgg-saturn-pro-soft",
      "zowie-g-sr-se-gris",
      "steelseries-qck-performance-control",
    ]);
    expect(getEditorialBestPage("mouse-skates")?.productType).toBe("mouse-skate");
    expect(getEditorialBestPage("gaming-iems")?.pickSlugs[0]?.slug).toBe("7hz-salnotes-zero");
    expect(getEditorialBestPage("budget-iems-india")?.pickSlugs.map((pick) => pick.slug)).toContain(
      "moondrop-position",
    );
  });
});
