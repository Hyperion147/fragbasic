import { describe, expect, it } from "vitest";
import { getBestPageIemPicks, getBestPagePicks, getBestPageSkatePicks } from "./best-pages";
import type { MouseSkate } from "@/types/accessory";
import type { Iem } from "@/types/iem";
import type { Mousepad } from "@/types/mousepad";

describe("best page copy", () => {
  it("corrects the Type-99 Soft sensitivity recommendation", () => {
    const picks = getBestPagePicks(
      {
        pickSlugs: [
          {
            slug: "artisan-type-99-soft",
            label: "Control",
            reason: "Slow control pad",
            bestFor: "High-sens aimers or anyone who consistently overflicks.",
          },
        ],
      },
      [{ slug: "artisan-type-99-soft" } as Mousepad],
    );

    expect(picks[0]?.bestFor).toBe(
      "Low-sens aimers or anyone who consistently overflicks.",
    );
  });

  it("drops unpublished or missing catalog picks", () => {
    expect(
      getBestPageIemPicks(
        { pickSlugs: [{ slug: "missing-iem", label: "A", reason: "B", bestFor: "C" }] },
        [{ slug: "7hz-salnotes-zero" } as Iem],
      ),
    ).toEqual([]);
    expect(
      getBestPageSkatePicks(
        { pickSlugs: [{ slug: "xraypad-jade-speed-dots", label: "A", reason: "B", bestFor: "C" }] },
        [{ slug: "xraypad-jade-speed-dots" } as MouseSkate],
      ),
    ).toHaveLength(1);
  });

  it("keeps India budget IEM picks inside the verified ₹1,000–₹5,000 band", () => {
    const picks = getBestPageIemPicks(
      {
        slug: "budget-iems-india",
        pickSlugs: [
          { slug: "7hz-salnotes-zero", label: "A", reason: "B", bestFor: "C" },
          { slug: "simgot-ew200", label: "A", reason: "B", bestFor: "C" },
        ],
      },
      [
        { slug: "7hz-salnotes-zero", buying: { priceInr: 1879 } } as Iem,
        { slug: "simgot-ew200", buying: { priceInr: 5115 } } as Iem,
      ],
    );

    expect(picks.map((pick) => pick.slug)).toEqual(["7hz-salnotes-zero"]);
  });
});

