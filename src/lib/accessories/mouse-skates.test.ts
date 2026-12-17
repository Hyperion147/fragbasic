import { describe, expect, it } from "vitest";

import {
  DEFAULT_MOUSE_SKATE_FILTERS,
  MOUSE_SKATE_UNKNOWN_FILTER,
  buildMouseSkateCatalogHref,
  buildMouseSkateCompareHref,
  buildMouseSkateStarterMatchups,
  filterAndSortMouseSkates,
  getMouseSkateCompatibilityType,
  getMouseSkateDimensionsSummary,
  getMouseSkateEvidenceSummary,
  getMouseSkateFacetOptions,
  getMouseSkateIllustrationVisual,
  getMouseSkateSupportedSurfaces,
  getRelatedMouseSkates,
  parseMouseSkateCompareParams,
  parseMouseSkateFiltersFromParams,
  resolveMouseSkateVariantSpecs,
  serializeMouseSkateFiltersToParams,
  summarizeMouseSkateDifferences,
} from "@/lib/accessories/mouse-skates";
import type { MouseSkate } from "@/types/accessory";

function makeSkate(overrides: Partial<MouseSkate> & Pick<MouseSkate, "id" | "slug" | "brand" | "name">): MouseSkate {
  return {
    material: "ptfe",
    shape: "dots",
    bestFor: [],
    avoidIf: [],
    sources: [],
    ...overrides,
  };
}

const sampleSkates: MouseSkate[] = [
  makeSkate({
    id: "xraypad-jade-speed-dots",
    slug: "xraypad-jade-speed-dots",
    brand: "Xraypad",
    name: "Jade Speed Dots",
    material: "ptfe",
    shape: "dots",
    variants: [{ diameterMm: 6.5, thicknessMm: 0.8, quantity: 40, color: "white" }],
    surfaceFit: { cloth: "excellent", hybrid: "good", glass: "avoid", plastic: "good" },
  }),
  makeSkate({
    id: "xraypad-obsidian-air-donuts",
    slug: "xraypad-obsidian-air-donuts",
    brand: "Xraypad",
    name: "Obsidian Air Donuts",
    material: "hardened-ptfe",
    shape: "donuts",
    variants: [{ diameterMm: 9.5, thicknessMm: 0.85, quantity: 32, color: "purple" }],
    surfaceFit: { cloth: "excellent", hybrid: "good", glass: "excellent" },
  }),
  makeSkate({
    id: "wallhack-uhmwpe-pills",
    slug: "wallhack-uhmwpe-pills",
    brand: "WALLHACK",
    name: "UHMWPE Pills",
    material: "uhmwpe",
    shape: "pills",
    variants: [{ lengthMm: 14, widthMm: 7, thicknessMm: 0.8, quantity: 24, label: "14×7mm Pills" }],
    surfaceFit: { glass: "excellent", cloth: "usable" },
  }),
  makeSkate({
    id: "corepad-skatez-pro",
    slug: "corepad-skatez-pro",
    brand: "Corepad",
    name: "Skatez Pro",
    material: "ptfe",
    shape: "mouse-specific",
    thicknessMm: 0.75,
    surfaceFit: { cloth: "excellent", hybrid: "good", glass: "avoid" },
  }),
  makeSkate({
    id: "pmm-smoothies",
    slug: "pmm-smoothies",
    brand: "PMM",
    name: "Smoothies",
    aliases: ["PMM Dot Skates"],
    material: null,
    shape: "dots",
    surfaceFit: null,
  }),
  makeSkate({
    id: "unverified-stub",
    slug: "unverified-stub",
    brand: "Ultraglide",
    name: "Mystery Prototype",
    material: null,
    shape: null,
    surfaceFit: null,
  }),
];

describe("mouse skate catalog helpers", () => {
  it("classifies universal vs mouse-specific vs unknown compatibility from shape", () => {
    expect(getMouseSkateCompatibilityType({ shape: "dots" })).toBe("universal");
    expect(getMouseSkateCompatibilityType({ shape: "donuts" })).toBe("universal");
    expect(getMouseSkateCompatibilityType({ shape: "pills" })).toBe("universal");
    expect(getMouseSkateCompatibilityType({ shape: "mouse-specific" })).toBe("mouse-specific");
    expect(getMouseSkateCompatibilityType({ shape: null })).toBe("unknown");
  });

  it("extracts footprint, pill dimensions, thickness, and quantity accurately", () => {
    expect(getMouseSkateDimensionsSummary(sampleSkates[0])).toEqual({
      footprint: "Ø 6.5 mm",
      thickness: "0.8 mm",
      minThicknessMm: 0.8,
      maxThicknessMm: 0.8,
      quantity: "40 pcs",
      compact: "Ø 6.5 mm · 0.8 mm",
    });

    expect(getMouseSkateDimensionsSummary(sampleSkates[2])).toEqual({
      footprint: "14×7 mm",
      thickness: "0.8 mm",
      minThicknessMm: 0.8,
      maxThicknessMm: 0.8,
      quantity: "24 pcs",
      compact: "14×7 mm · 0.8 mm",
    });

    expect(getMouseSkateDimensionsSummary(sampleSkates[5])).toEqual({
      footprint: null,
      thickness: null,
      minThicknessMm: null,
      maxThicknessMm: null,
      quantity: null,
      compact: null,
    });
  });

  it("derives supported surfaces only from verified excellent/good fit and ignores avoid/usable", () => {
    expect(getMouseSkateSupportedSurfaces(sampleSkates[0]).map((s) => s.surface)).toEqual([
      "cloth",
      "hybrid",
      "plastic",
    ]);
    expect(getMouseSkateSupportedSurfaces(sampleSkates[2]).map((s) => s.surface)).toEqual([
      "glass",
    ]);
    expect(getMouseSkateSupportedSurfaces(sampleSkates[4])).toEqual([]);
  });

  it("filters by brand, material (including unknown), shape, surface, compatibility, and search", () => {
    expect(
      filterAndSortMouseSkates(sampleSkates, {
        ...DEFAULT_MOUSE_SKATE_FILTERS,
        surface: "glass",
      }).map((s) => s.slug),
    ).toEqual(["wallhack-uhmwpe-pills", "xraypad-obsidian-air-donuts"]);

    expect(
      filterAndSortMouseSkates(sampleSkates, {
        ...DEFAULT_MOUSE_SKATE_FILTERS,
        material: MOUSE_SKATE_UNKNOWN_FILTER,
      }).map((s) => s.slug),
    ).toEqual(["pmm-smoothies", "unverified-stub"]);

    expect(
      filterAndSortMouseSkates(sampleSkates, {
        ...DEFAULT_MOUSE_SKATE_FILTERS,
        compatibility: "mouse-specific",
      }).map((s) => s.slug),
    ).toEqual(["corepad-skatez-pro"]);

    expect(
      filterAndSortMouseSkates(sampleSkates, {
        ...DEFAULT_MOUSE_SKATE_FILTERS,
        surface: MOUSE_SKATE_UNKNOWN_FILTER,
      }).map((s) => s.slug),
    ).toEqual(["pmm-smoothies", "unverified-stub"]);

    expect(
      filterAndSortMouseSkates(sampleSkates, {
        ...DEFAULT_MOUSE_SKATE_FILTERS,
        query: "pmm dot",
      }).map((s) => s.slug),
    ).toEqual(["pmm-smoothies"]);
  });

  it("sorts objectively by thickness placing unknown thickness entries last", () => {
    const thinFirst = filterAndSortMouseSkates(sampleSkates, {
      ...DEFAULT_MOUSE_SKATE_FILTERS,
      sort: "thickness-asc",
    }).map((s) => s.slug);

    expect(thinFirst[0]).toBe("corepad-skatez-pro");
    expect(thinFirst.slice(-2)).toEqual(["pmm-smoothies", "unverified-stub"]);

    const thickFirst = filterAndSortMouseSkates(sampleSkates, {
      ...DEFAULT_MOUSE_SKATE_FILTERS,
      sort: "thickness-desc",
    }).map((s) => s.slug);

    expect(thickFirst[0]).toBe("xraypad-obsidian-air-donuts");
    expect(thickFirst.slice(-2)).toEqual(["pmm-smoothies", "unverified-stub"]);
  });

  it("computes facet counts including unknown material/shape/surface buckets", () => {
    const facets = getMouseSkateFacetOptions(sampleSkates);
    expect(facets.materials.find((m) => m.value === MOUSE_SKATE_UNKNOWN_FILTER)?.count).toBe(2);
    expect(facets.shapes.find((s) => s.value === MOUSE_SKATE_UNKNOWN_FILTER)?.count).toBe(1);
    expect(facets.surfaces.find((s) => s.value === "glass")?.count).toBe(2);
    expect(facets.compatibilities.find((c) => c.value === "universal")?.count).toBe(4);
    expect(facets.compatibilities.find((c) => c.value === "mouse-specific")?.count).toBe(1);
    expect(facets.compatibilities.find((c) => c.value === "unknown")?.count).toBe(1);
  });

  it("round-trips valid URL params and safely ignores unknown sort/surface values", () => {
    const serialized = serializeMouseSkateFiltersToParams({
      query: "obsidian",
      brand: "Xraypad",
      material: "hardened-ptfe",
      shape: "donuts",
      surface: "glass",
      compatibility: "universal",
      sort: "thickness-desc",
    });
    expect(parseMouseSkateFiltersFromParams(serialized)).toEqual({
      query: "obsidian",
      brand: "Xraypad",
      material: "hardened-ptfe",
      shape: "donuts",
      surface: "glass",
      compatibility: "universal",
      sort: "thickness-desc",
    });

    const invalid = new URLSearchParams("sort=fastest&surface=invalid&fit=bogus");
    expect(parseMouseSkateFiltersFromParams(invalid)).toEqual(DEFAULT_MOUSE_SKATE_FILTERS);
  });

  it("derives verified illustration colorways from variant color and uses neutral schematic when unknown", () => {
    const purple = getMouseSkateIllustrationVisual(sampleSkates[1]);
    expect(purple.hasVerifiedColor).toBe(true);
    expect(purple.colorName).toBe("Purple");

    const neutral = getMouseSkateIllustrationVisual(sampleSkates[4]);
    expect(neutral.hasVerifiedColor).toBe(false);
    expect(neutral.colorName).toBe("Neutral schematic");

    const preferredYellow = getMouseSkateIllustrationVisual(sampleSkates[1], "yellow");
    expect(preferredYellow.hasVerifiedColor).toBe(true);
    expect(preferredYellow.colorName).toBe("Yellow");
  });

  it("isolates per-variant specifications without mixing unrelated variants", () => {
    const multiVariant = makeSkate({
      id: "wallhack-ptfe-dots",
      slug: "wallhack-ptfe-dots",
      brand: "WALLHACK",
      name: "PTFE Dots",
      shape: "dots",
      variants: [
        {
          diameterMm: 7,
          thicknessMm: 0.8,
          quantity: 40,
          color: "black",
          label: "7.0mm Black (40 pcs)",
          sku: "WH-BLK",
        },
        {
          diameterMm: 9,
          thicknessMm: 0.85,
          thicknessToleranceMm: 0.05,
          color: "yellow",
          label: "9.0mm Yellow",
          compatibleMice: ["Logitech G Pro X Superlight 2"],
          notes: "Wider base footprint",
        },
      ],
    });

    const first = resolveMouseSkateVariantSpecs(multiVariant, 0);
    expect(first.dimensions).toBe("Ø 7 mm");
    expect(first.thickness).toBe("0.8 mm");
    expect(first.quantity).toBe("40 pcs");
    expect(first.color).toBe("Black");
    expect(first.sku).toBe("WH-BLK");
    expect(first.compatibleMice).toEqual([]);
    expect(first.notes).toBeNull();

    const second = resolveMouseSkateVariantSpecs(multiVariant, 1);
    expect(second.dimensions).toBe("Ø 9 mm");
    expect(second.thickness).toBe("0.85 ± 0.05 mm");
    expect(second.quantity).toBeNull();
    expect(second.color).toBe("Yellow");
    expect(second.sku).toBeNull();
    expect(second.compatibleMice).toEqual(["Logitech G Pro X Superlight 2"]);
    expect(second.notes).toBe("Wider base footprint");
  });

  it("distinguishes evidence basis honestly without implying FragBasic physical testing", () => {
    const officialOnly = makeSkate({
      id: "official-only",
      slug: "official-only",
      brand: "Test",
      name: "Official Only",
      performanceProfile: { evidenceBasis: "manufacturer-claimed" },
      research: { reviewCoverage: "independent-review-needed" },
      sources: [{ label: "Brand page", type: "official", url: "https://example.com" }],
    });
    const officialEvidence = getMouseSkateEvidenceSummary(officialOnly);
    expect(officialEvidence.basis).toBe("manufacturer-claimed");
    expect(officialEvidence.needsIndependentReview).toBe(true);
    expect(officialEvidence.disclosure).toContain("Independent reviews");

    const mixed = makeSkate({
      id: "mixed-skate",
      slug: "mixed-skate",
      brand: "Test",
      name: "Mixed",
      performanceProfile: { evidenceBasis: "mixed" },
      sources: [
        { label: "Brand page", type: "official", url: "https://example.com/1" },
        { label: "Community thread", type: "reddit", url: "https://example.com/2" },
      ],
    });
    const mixedEvidence = getMouseSkateEvidenceSummary(mixed);
    expect(mixedEvidence.basis).toBe("mixed");
    expect(mixedEvidence.needsIndependentReview).toBe(false);
    expect(mixedEvidence.disclosure).toContain("has not physically tested");
  });

  it("parses comparison URL formats, tracks invalid slugs, and builds canonical URLs", () => {
    const valid = new Set(sampleSkates.map((s) => s.slug));

    const multi = parseMouseSkateCompareParams(
      new URLSearchParams(
        "skates=xraypad-jade-speed-dots,draft-or-bad,xraypad-obsidian-air-donuts,xraypad-jade-speed-dots",
      ),
      valid,
    );
    expect(multi).toEqual({
      slugs: ["xraypad-jade-speed-dots", "xraypad-obsidian-air-donuts"],
      invalidSlugs: ["draft-or-bad"],
      hasExplicitParam: true,
    });

    const legacyLeft = parseMouseSkateCompareParams(
      new URLSearchParams("left=wallhack-uhmwpe-pills"),
      valid,
    );
    expect(legacyLeft).toEqual({
      slugs: ["wallhack-uhmwpe-pills"],
      invalidSlugs: [],
      hasExplicitParam: true,
    });

    expect(buildMouseSkateCompareHref([])).toBe("/accessories/mouse-skates/compare");
    expect(buildMouseSkateCompareHref(["xraypad-jade-speed-dots"])).toBe(
      "/accessories/mouse-skates/compare?left=xraypad-jade-speed-dots",
    );
    expect(
      buildMouseSkateCompareHref([
        "xraypad-jade-speed-dots",
        "xraypad-obsidian-air-donuts",
      ]),
    ).toBe(
      "/accessories/mouse-skates/compare?skates=xraypad-jade-speed-dots,xraypad-obsidian-air-donuts",
    );
    expect(buildMouseSkateCatalogHref(["xraypad-jade-speed-dots"])).toBe(
      "/accessories/mouse-skates?compare=xraypad-jade-speed-dots",
    );
  });

  it("ranks explainable related skates by family, form factor, material, and surface fit", () => {
    const familyCatalog: MouseSkate[] = [
      makeSkate({
        id: "xraypad-jade-speed-dots",
        slug: "xraypad-jade-speed-dots",
        brand: "Xraypad",
        name: "Jade Speed Dots",
        series: "Jade Speed",
        material: "ptfe",
        shape: "dots",
        surfaceFit: { cloth: "excellent", hybrid: "good", glass: "avoid" },
      }),
      makeSkate({
        id: "xraypad-jade-speed-donuts",
        slug: "xraypad-jade-speed-donuts",
        brand: "Xraypad",
        name: "Jade Speed Donuts",
        series: "Jade Speed",
        material: "ptfe",
        shape: "donuts",
        surfaceFit: { cloth: "excellent", hybrid: "good", glass: "avoid" },
      }),
      ...sampleSkates.slice(1),
    ];

    const related = getRelatedMouseSkates(familyCatalog[0], familyCatalog, 4);
    expect(related[0]?.skate.slug).toBe("xraypad-jade-speed-donuts");
    expect(related[0]?.relationship).toBe("family-form-factor");
    expect(related[0]?.reason).toContain("Same Jade Speed family");
    expect(related[0]?.reason).toContain("Donuts");
    expect(related.some((r) => r.skate.slug === "corepad-skatez-pro")).toBe(true);
    expect(related.every((r) => r.skate.slug !== "unverified-stub")).toBe(true);
  });

  it("summarizes factual comparison differences and generates starter matchups", () => {
    const diffs = summarizeMouseSkateDifferences([sampleSkates[0], sampleSkates[1]]);
    expect(diffs.find((d) => d.key === "material")).toMatchObject({
      differs: true,
      summary: "PTFE vs Hardened PTFE",
    });
    expect(diffs.find((d) => d.key === "shape")).toMatchObject({
      differs: true,
      summary: "Dots vs Donuts",
    });
    expect(diffs.find((d) => d.key === "cloth-fit")).toMatchObject({
      differs: false,
      summary: "All excellent",
    });

    const starters = buildMouseSkateStarterMatchups(sampleSkates);
    expect(starters.length).toBeGreaterThan(0);
    expect(starters[0]?.slugs.length).toBeGreaterThanOrEqual(2);
  });
});
