import { describe, expect, it } from "vitest";
import { getBestPagePicks } from "./best-pages";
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
});
