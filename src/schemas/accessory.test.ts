import { describe, expect, it } from "vitest";

import {
  compareMouseSkatesBySpeed,
  formatMouseSkateMaterial,
  formatMouseSkateRating,
  formatMouseSkateShape,
  getApprovedMouseSkateImage,
  getMouseSkateSurfaceFitClass,
} from "@/lib/accessories/mouse-skates";
import { mouseSkateSchema } from "@/schemas/accessory";
import { manifestRecordSchema } from "@/schemas/mouse-skate-manifest";
import type { MouseSkate } from "@/types/accessory";

describe("mouseSkateSchema", () => {
  it("accepts legacy published mouse skate records without changes", () => {
    const legacy = {
      id: "xraypad-jade-speed-dots",
      slug: "xraypad-jade-speed-dots",
      brand: "Xraypad",
      name: "Jade Speed Dots",
      series: "Jade",
      material: "ptfe",
      shape: "dots",
      thicknessMm: 0.8,
      diameterMm: 6.5,
      quantity: "40 dots",
      visual: {
        colorName: "Jade green",
        primaryHex: "#9ae6b4",
        secondaryHex: "#f0fff4",
        textHex: "#07130c",
      },
      ratings: {
        speed: 9.6,
        control: 4.2,
        stoppingPower: 3.8,
        smoothness: 9.2,
        noiseControl: 5.8,
        durability: 6.6,
        glassCompatibility: 2.5,
        ratingConfidence: "community",
      },
      surfaceFit: {
        cloth: "excellent",
        hybrid: "excellent",
        glass: "avoid",
        plastic: "good",
        coated: "usable",
      },
      bestFor: ["Low-friction tracking"],
      avoidIf: ["You mainly use a glasspad"],
      notes: "Speed-oriented PTFE dots.",
      communitySummary: "Quick glide on cloth.",
      sources: [
        {
          label: "X-Raypad official",
          type: "official",
          url: "https://shop.x-raypad.com/shop/jade-diy-mouse-skates-universal-0-8mm-ptfe-dots/",
        },
      ],
    };

    const parsed = mouseSkateSchema.parse(legacy);
    expect(parsed.id).toBe("xraypad-jade-speed-dots");
    expect(parsed.ratings?.speed).toBe(9.6);
    expect(parsed.surfaceFit?.glass).toBe("avoid");
  });

  it("accepts draft records with unknown material, shape, ratings, and expanded v2 fields", () => {
    const draft = {
      id: "ultraglide-rs2",
      slug: "ultraglide-rs2",
      brand: "Ultraglide",
      name: "RS2",
      aliases: ["Meow Gaming RS2"],
      material: null,
      shape: null,
      variants: [
        { diameterMm: 8, innerDiameterMm: 3.6, thicknessMm: 0.85, quantity: 20, color: "black" },
      ],
      construction: {
        edgeProfile: "rounded",
        dampingLayer: "PORON",
        protectiveFilm: true,
      },
      images: {
        main: null,
        candidate: {
          sourcePage: "https://respawngt.com/products/meow-gaming-ultraglide-skates-zowie",
          assetUrl: null,
          rights: "unverified",
          status: "needs_variant_check_and_permission",
          assetRetrieval: "candidate-page-only",
        },
      },
      description: "Variant in Meow Gaming range.",
      ratings: null,
      surfaceFit: null,
      surfacePerformance: {
        cloth: { fit: "good", summary: "Controlled cloth feel." },
        hybrid: null,
        glass: { fit: "excellent", durability: 8.5 },
      },
      availability: {
        india: "unknown",
        retailers: [
          {
            name: "GenesisPC",
            region: "india",
            url: "https://www.genesispc.in/products/xraypad-u9-universal-dots",
            checkedAt: "2026-12-17",
          },
        ],
      },
      communitySummary: null,
      notes: "Verify SKU.",
      sources: [
        {
          label: "Respawn store listing",
          type: "store",
          url: "https://respawngt.com/products/meow-gaming-ultraglide-skates-zowie",
          accessedAt: "2026-12-17",
          testingConditions: {
            pad: "SP-004",
            surfaceType: "glass",
            dotCount: 6,
            duration: "1 month",
          },
        },
      ],
      research: {
        reviewCoverage: "review-link-needs-assessment",
        confidence: "unverified",
        completeness: "needs-identity-verification",
        manifestFormat: "fragbasic-skate-research-v0.1",
        researchedAt: "2026-12-17",
      },
    };

    const parsed = mouseSkateSchema.parse(draft);
    expect(parsed.material).toBeNull();
    expect(parsed.shape).toBeNull();
    expect(parsed.ratings).toBeNull();
    expect(parsed.bestFor).toEqual([]);
    expect(parsed.avoidIf).toEqual([]);
  });

  it("keeps legacy persisted titanium records readable while rejecting titanium in research manifests", () => {
    const legacyPersisted = mouseSkateSchema.safeParse({
      id: "xraypad-titanium-u9-air-dots",
      slug: "xraypad-titanium-u9-air-dots",
      brand: "Xraypad",
      name: "Titanium U9 Air Dots",
      material: "titanium",
      shape: "dots",
    });

    expect(legacyPersisted.success).toBe(true);

    const manifestWithTitanium = manifestRecordSchema.safeParse({
      proposedSlug: "xraypad-titanium-u9-air-dots",
      existingSlug: "xraypad-titanium-u9-air-dots",
      brand: "Xraypad",
      name: "Titanium U9 Air Dots",
      material: "titanium",
      shape: "dots",
      variants: [],
      description: null,
      communitySummary: null,
      reviewCoverage: "independent-review-needed",
      sources: [],
      image: {
        sourcePage: null,
        assetUrl: null,
        rights: "unverified",
        status: "needs_variant_check_and_permission",
        assetRetrieval: "candidate-page-only",
      },
      performanceRatings: null,
      notes: null,
      publicationStatus: "draft",
    });

    expect(manifestWithTitanium.success).toBe(false);
  });

  it("supports pills shape", () => {
    const parsed = mouseSkateSchema.parse({
      id: "wallhack-uhmwpe-pills",
      slug: "wallhack-uhmwpe-pills",
      brand: "WALLHACK",
      name: "UHMW-PE Pills",
      material: "uhmwpe",
      shape: "pills",
    });

    expect(parsed.shape).toBe("pills");
  });
});

describe("mouse skate helpers", () => {
  it("never promotes unverified or candidate image URLs to approved images", () => {
    const unverifiedCandidate = {
      brand: "PMM",
      name: "Smoothies",
      images: {
        main: null,
        candidate: {
          sourcePage: "https://pmm.gg/products/smoothies",
          assetUrl: "https://pmm.gg/cdn/shop/files/Smoothies.png",
          rights: "unverified" as const,
        },
      },
    };
    expect(getApprovedMouseSkateImage(unverifiedCandidate)).toBeNull();

    const unverifiedMain = {
      brand: "PMM",
      name: "Smoothies",
      images: {
        main: "https://res.cloudinary.com/demo/image/upload/v1/smoothies.webp",
        rights: "unverified" as const,
      },
    };
    expect(getApprovedMouseSkateImage(unverifiedMain)).toBeNull();

    const approved = {
      brand: "PMM",
      name: "Smoothies",
      images: {
        main: "https://res.cloudinary.com/demo/image/upload/v1/smoothies.webp",
        alt: "PMM Smoothies dot skates",
        attribution: "PMM press kit",
        rights: "brand-provided" as const,
      },
    };
    expect(getApprovedMouseSkateImage(approved)).toEqual({
      src: "https://res.cloudinary.com/demo/image/upload/v1/smoothies.webp",
      alt: "PMM Smoothies dot skates",
      attribution: "PMM press kit",
    });
  });

  it("handles unknown ratings, materials, shapes, and surface fits cleanly", () => {
    expect(formatMouseSkateRating(null)).toBe("—");
    expect(formatMouseSkateRating(undefined)).toBe("—");
    expect(formatMouseSkateRating(8.4)).toBe("8.4");
    expect(formatMouseSkateMaterial(null)).toBe("Unknown");
    expect(formatMouseSkateMaterial("uhmwpe")).toBe("UHMWPE");
    expect(formatMouseSkateMaterial("pom")).toBe("POM");
    expect(formatMouseSkateShape(null)).toBe("Unknown");
    expect(formatMouseSkateShape("pills")).toBe("Pills");
    expect(getMouseSkateSurfaceFitClass(null)).toContain("text-muted-foreground");
    expect(getMouseSkateSurfaceFitClass("unknown")).toContain("text-muted-foreground");
    expect(getMouseSkateSurfaceFitClass("avoid")).toContain("--fit-avoid-fg");
  });

  it("sorts unrated skates after rated skates in both speed directions", () => {
    const fast = { brand: "A", name: "Fast", ratings: { speed: 9.5 } } as MouseSkate;
    const slow = { brand: "B", name: "Slow", ratings: { speed: 5.5 } } as MouseSkate;
    const unrated = { brand: "C", name: "Unrated", ratings: null } as MouseSkate;

    expect([unrated, slow, fast].sort((a, b) => compareMouseSkatesBySpeed(a, b, "fastest"))).toEqual([
      fast,
      slow,
      unrated,
    ]);
    expect([unrated, fast, slow].sort((a, b) => compareMouseSkatesBySpeed(a, b, "slowest"))).toEqual([
      slow,
      fast,
      unrated,
    ]);
  });
});
