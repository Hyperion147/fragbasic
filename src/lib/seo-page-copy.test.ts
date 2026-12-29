import { describe, expect, it } from "vitest";
import { getEditorialBestPage } from "./best-page-guides";
import { clampDescription } from "./seo";
import {
  appendMissingGlasspadPicks,
  getBestPageFaqs,
  getBestPagePicksForDisplay,
  getBestPageSeoCopy,
  getMouseSkateCatalogFaqs,
  getMouseSkateCatalogSeoCopy,
  getUniversalCompareSeoCopy,
} from "./seo-page-copy";
import type { BestPagePickWithMousepad } from "./best-pages";
import type { Mousepad } from "@/types/mousepad";

function pad(
  slug: string,
  brand: string,
  name: string,
  options: Partial<Mousepad> & {
    speed?: number;
    confidence?: Mousepad["feel"]["ratingConfidence"];
    category?: Mousepad["category"];
  } = {},
): Mousepad {
  return {
    slug,
    brand,
    name,
    category: options.category ?? "glass",
    feel: {
      speed: options.speed ?? 8,
      control: 5,
      stoppingPower: 5,
      staticFriction: 5,
      dynamicFriction: 5,
      microAdjustments: 8,
      ratingConfidence: options.confidence ?? "community",
    },
    recommendedFor: { games: ["apex"], aimStyles: ["tracking"], sensitivity: ["medium"] },
    ...options,
  } as Mousepad;
}

function pick(mousepad: Mousepad): BestPagePickWithMousepad {
  return {
    slug: mousepad.slug,
    label: "Pick",
    reason: "Existing pick",
    bestFor: "Testing",
    mousepad,
  };
}

function serpTitle(title: string) {
  const social = `${title} | FragBasic`;
  return social.length > 62 ? title : social;
}

describe("SEO page copy", () => {
  const glassPicks = [
    pick(pad("tekkusai-phantom", "Tekkusai", "Phantom", { speed: 9.4 })),
    pick(pad("wallhack-sp-005", "Wallhack", "SP-005", { speed: 8.7 })),
  ];
  const valorantPicks = [
    pick(pad("artisan-zero-soft", "Artisan", "Zero Soft", { category: "balanced-control", speed: 6.8 })),
    pick(pad("lgg-saturn-pro-soft", "LGG", "Saturn Pro Soft", { category: "control", speed: 5.3 })),
  ];

  it("keeps glasspads and VALORANT titles and descriptions in snippet range", () => {
    const glass = getBestPageSeoCopy(
      { slug: "glasspads", title: "Best Glasspads", description: "Glass guide" },
      glassPicks,
    );
    const valorant = getBestPageSeoCopy(
      {
        slug: "valorant-mousepads",
        title: "Best VALORANT Mousepads",
        description: "VALORANT guide",
      },
      valorantPicks,
    );

    for (const copy of [glass, valorant]) {
      expect(serpTitle(copy.title).length).toBeGreaterThanOrEqual(50);
      expect(serpTitle(copy.title).length).toBeLessThanOrEqual(60);
      expect(copy.description.length).toBeGreaterThanOrEqual(140);
      expect(copy.description.length).toBeLessThanOrEqual(155);
      expect(clampDescription(copy.description)).toBe(copy.description);
    }

    expect(glass.title).toContain("Best Glass Mousepad");
    expect(glass.description).toContain("2 ranked glass mousepads");
    expect(valorant.title).toContain("VALORANT");
  });

  it("uses live catalog counts for compare and skate snippets", () => {
    const compare = getUniversalCompareSeoCopy(66);
    const skates = getMouseSkateCatalogSeoCopy(12);

    for (const copy of [compare, skates]) {
      expect(serpTitle(copy.title).length).toBeGreaterThanOrEqual(50);
      expect(serpTitle(copy.title).length).toBeLessThanOrEqual(60);
      expect(copy.description.length).toBeGreaterThanOrEqual(140);
      expect(copy.description.length).toBeLessThanOrEqual(155);
      expect(clampDescription(copy.description)).toBe(copy.description);
    }

    expect(compare.description).toContain("66 mousepads");
    expect(skates.description).toContain("12 mouse skates");
  });

  it("leaves the best mouse skates search to the ranked guide", () => {
    const guide = getEditorialBestPage("mouse-skates");
    expect(guide?.seoTitle).toMatch(/best mouse skates/i);
    expect(getMouseSkateCatalogSeoCopy(12).title).not.toMatch(/best/i);
    for (const faq of getMouseSkateCatalogFaqs()) {
      expect(faq.q).not.toMatch(/best mouse skates/i);
    }
  });

  it("leaves speed and control titles on the CMS copy", () => {
    const copy = getBestPageSeoCopy(
      {
        slug: "speed-mousepads",
        title: "Best Speed Mousepads",
        description: "Fast cloth pads.",
      },
      valorantPicks,
    );
    expect(copy.title).toBe("Best Speed Mousepads");
  });

  it("writes query-matched FAQs for glasspads and VALORANT", () => {
    const glassFaqs = getBestPageFaqs(
      {
        slug: "glasspads",
        title: "Best Glasspads",
        badge: "Glass",
        thesis: "Pick glass for consistency.",
      },
      glassPicks,
    );
    const valorantFaqs = getBestPageFaqs(
      {
        slug: "valorant-mousepads",
        title: "Best VALORANT Mousepads",
        badge: "VALORANT",
        thesis: "Pick stopping power.",
      },
      valorantPicks,
    );

    expect(glassFaqs[0]?.q).toBe("What is the best glass mousepad?");
    expect(glassFaqs[0]?.a).toContain("Tekkusai Phantom");
    expect(valorantFaqs[0]?.q).toBe("What is the best mousepad for VALORANT?");
    expect(valorantFaqs[0]?.a).toContain("Artisan Zero Soft");
  });
});

describe("glasspad ranking supplements", () => {
  const phantom = pad("tekkusai-phantom", "Tekkusai", "Phantom", { speed: 9.4 });
  const rin = pad("dysphoria-rin", "Dysphoria", "Rin", { speed: 10 });
  const maki = pad("dysphoria-maki", "Dysphoria", "Maki", { speed: 8 });
  const estimated = pad("tekkusai-kohaku", "Tekkusai", "Kohaku", {
    speed: 9.9,
    confidence: "estimated",
  });
  const cloth = pad("lgg-neptune-pro-soft", "LGG", "Neptune Pro Soft", {
    category: "speed",
    speed: 8.8,
  });

  it("adds up to five community-backed glasspads and skips estimated scores", () => {
    const extras = appendMissingGlasspadPicks(
      [pick(phantom)],
      [phantom, rin, maki, estimated, cloth],
    );

    expect(extras.map((item) => item.slug)).toEqual([
      "tekkusai-phantom",
      "dysphoria-rin",
      "dysphoria-maki",
    ]);
    expect(extras[1]?.reason).toContain("Dysphoria Rin");
  });

  it("adds missing glasspads on the glass and speed rankings only", () => {
    const pads = [phantom, rin, cloth];
    const glass = getBestPagePicksForDisplay(
      {
        slug: "glasspads",
        pickSlugs: [{ slug: phantom.slug, label: "Fastest", reason: "Fast", bestFor: "Speed" }],
      },
      pads,
    );
    const speed = getBestPagePicksForDisplay(
      {
        slug: "speed-mousepads",
        pickSlugs: [{ slug: cloth.slug, label: "Cloth", reason: "Fast cloth", bestFor: "Tracking" }],
      },
      pads,
    );
    const control = getBestPagePicksForDisplay(
      {
        slug: "control-mousepads",
        pickSlugs: [{ slug: cloth.slug, label: "Cloth", reason: "Fast cloth", bestFor: "Tracking" }],
      },
      pads,
    );

    expect(glass.map((item) => item.slug)).toEqual(["tekkusai-phantom", "dysphoria-rin"]);
    expect(speed.map((item) => item.slug)).toEqual([
      "lgg-neptune-pro-soft",
      "dysphoria-rin",
      "tekkusai-phantom",
    ]);
    expect(control.map((item) => item.slug)).toEqual(["lgg-neptune-pro-soft"]);
  });
});
