import { describe, expect, it } from "vitest";

import {
  ALL_FILTER_VALUE,
  filterMousepads,
  getDefaultMousepadFilters,
  getGlasspadBrandOptions,
  getMousepadAvailabilityOptions,
  getMousepadSurfaceOptions,
} from "./filters";
import type { Mousepad } from "@/types/mousepad";

function pad(overrides: Partial<Mousepad> & Pick<Mousepad, "slug" | "brand" | "name">): Mousepad {
  return {
    id: overrides.slug,
    category: "control",
    surface: "cloth",
    base: "rubber",
    softness: "soft",
    communityConsensus: {
      summary: "Fixture",
      commonComparisons: [],
      strengths: [],
      weaknesses: [],
    },
    sizes: [{ label: "XL", width: 490, height: 420, thickness: 4, unit: "mm" }],
    feel: {
      speed: 5,
      control: 8,
      stoppingPower: 8,
      staticFriction: 5,
      dynamicFriction: 5,
      microAdjustments: 7,
      ratingConfidence: "community",
    },
    environment: {
      humidityResistance: 6,
      sweatResistance: 6,
      dustHairResistance: 6,
      washable: true,
    },
    texture: {
      feel: "smooth",
      skinComfort: 7,
      sleeveFriendly: true,
      noiseLevel: "quiet",
    },
    recommendedFor: {
      games: ["valorant"],
      aimStyles: ["control"],
      sensitivity: ["medium"],
    },
    availability: { global: true, india: "available" },
    price: {},
    personal: { owned: false, tested: false },
    sources: [],
    visuals: { defaultColorway: "black", colorways: [] },
    images: { main: "/pad.png" },
    ...overrides,
  } as Mousepad;
}

describe("mousepad catalog filters", () => {
  const pads = [
    pad({ slug: "cloth-available", brand: "Artisan", name: "Zero", surface: "cloth" }),
    pad({
      slug: "hybrid-import",
      brand: "Xraypad",
      name: "Aqua",
      category: "speed",
      surface: "hybrid",
      availability: { global: true, india: "import-only" },
    }),
    pad({
      slug: "glass-limited",
      brand: "Wallhack",
      name: "SP-005",
      category: "glass",
      surface: "glass",
      availability: { global: true, india: "limited" },
    }),
  ];

  it("builds surface and India availability options from the catalog", () => {
    expect(getMousepadSurfaceOptions(pads).map((option) => option.value)).toEqual([
      "cloth",
      "hybrid",
      "glass",
    ]);
    expect(getMousepadAvailabilityOptions(pads).map((option) => option.value)).toEqual([
      "available",
      "limited",
      "import-only",
    ]);
    expect(getGlasspadBrandOptions(pads.filter((item) => item.category === "glass"))).toEqual([
      { label: "Wallhack", value: "Wallhack" },
    ]);
    expect(
      filterMousepads(pads, {
        ...getDefaultMousepadFilters(),
        brand: "Wallhack",
      }).map((item) => item.slug),
    ).toEqual(["glass-limited"]);
  });

  it("filters by surface and India availability without dropping sort", () => {
    const filtered = filterMousepads(pads, {
      ...getDefaultMousepadFilters(),
      surface: "hybrid",
      indiaAvailability: "import-only",
    });

    expect(filtered.map((item) => item.slug)).toEqual(["hybrid-import"]);
    expect(getDefaultMousepadFilters().surface).toBe(ALL_FILTER_VALUE);
  });
});
