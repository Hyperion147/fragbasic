import { describe, expect, it } from "vitest";

import {
  curatedGlasspadComparisons,
  curatedIemComparisons,
  mergePublishedComparisons,
} from "@/lib/curated-comparisons";
import { getIemHeadToHeadFaqs, getIemHeadToHeadRows } from "@/lib/iem-head-to-head";
import { iemFixture } from "../../e2e/fixtures/iem";
import type { Iem } from "@/types/iem";
import type { MousepadComparison } from "@/types/comparison";

describe("curated comparison catalog", () => {
  it("uses unique published-style slugs for glasspad and IEM matchups", () => {
    const glassSlugs = curatedGlasspadComparisons.map((comparison) => comparison.slug);
    const iemSlugs = curatedIemComparisons.map((comparison) => comparison.slug);

    expect(new Set(glassSlugs).size).toBe(glassSlugs.length);
    expect(new Set(iemSlugs).size).toBe(iemSlugs.length);
    expect(glassSlugs).toEqual([
      "wallhack-sp-005-vs-razer-atlas",
      "wallhack-sp-005-vs-tekkusai-singularity",
      "razer-atlas-vs-asus-rog-moonstone-ace-l",
    ]);
    expect(iemSlugs).toEqual([
      "truthear-hexa-vs-simgot-supermix-4",
      "simgot-em6l-vs-simgot-supermix-4",
      "truthear-gate-vs-tanchjim-bunny",
      "kefine-klean-vs-simgot-ew200",
    ]);
  });

  it("lets a published CMS comparison win over a curated slug", () => {
    const cms: MousepadComparison = {
      ...curatedGlasspadComparisons[0],
      title: "CMS title",
    };

    const merged = mergePublishedComparisons([cms]);
    expect(merged[0]?.title).toBe("CMS title");
    expect(merged.map((comparison) => comparison.slug)).toContain(
      "wallhack-sp-005-vs-tekkusai-singularity",
    );
  });

  it("does not publish a curated matchup when the CMS already reserved that slug", () => {
    const merged = mergePublishedComparisons(
      [],
      ["wallhack-sp-005-vs-razer-atlas"],
    );
    expect(merged.map((comparison) => comparison.slug)).not.toContain(
      "wallhack-sp-005-vs-razer-atlas",
    );
    expect(merged.map((comparison) => comparison.slug)).toContain(
      "wallhack-sp-005-vs-tekkusai-singularity",
    );
  });
});

describe("IEM head-to-head helpers", () => {
  it("builds rating rows and FAQs from published IEM scores", () => {
    const left = {
      ...iemFixture,
      slug: "left-iem",
      name: "Left",
      ratings: { ...iemFixture.ratings, fps: 8.8, imaging: 9.1, fragbasic: 8.6 },
    } as Iem;
    const right = {
      ...iemFixture,
      slug: "right-iem",
      name: "Right",
      ratings: { ...iemFixture.ratings, fps: 8.1, imaging: 8.4, fragbasic: 8.0 },
    } as Iem;

    const rows = getIemHeadToHeadRows(left, right);
    expect(rows.find((row) => row.key === "fps")?.result.leader?.slug).toBe("left-iem");
    expect(getIemHeadToHeadFaqs(left, right)[0]?.a).toContain("Left");
  });
});
