import { readFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";

import {
  planMouseSkateImport,
  validateMouseSkateManifest,
  type ExistingMouseSkateRecord,
} from "@/server/accessories/importer";
import type { MouseSkateResearchManifest } from "@/schemas/mouse-skate-manifest";

const MANIFEST_PATH = path.resolve(
  "scripts/data/fragbasic-mouse-skates-research-v0.1.json",
);

async function loadRealManifest(): Promise<MouseSkateResearchManifest> {
  const raw = JSON.parse(await readFile(MANIFEST_PATH, "utf8")) as unknown;
  const result = validateMouseSkateManifest(raw);
  expect(result.ok).toBe(true);
  expect(result.manifest).toBeDefined();
  return result.manifest!;
}

function makeExistingRow(
  overrides: Partial<ExistingMouseSkateRecord> & {
    id: string;
    slug: string;
    brand: string;
    name: string;
    material?: string | null;
    shape?: string | null;
  },
): ExistingMouseSkateRecord {
  const { id, slug, brand, name, material = "ptfe", shape = "dots", status = "published", data } = overrides;
  return {
    id,
    slug,
    brand,
    name,
    status,
    data: {
      id,
      slug,
      brand,
      name,
      series: "Legacy Series",
      material,
      shape,
      ratings: {
        speed: 8.5,
        control: 6.0,
        stoppingPower: 5.5,
        smoothness: 8.8,
        noiseControl: 7.0,
        durability: 7.5,
        glassCompatibility: 6.0,
        ratingConfidence: "community",
      },
      surfaceFit: {
        cloth: "excellent",
        hybrid: "good",
        glass: "usable",
        plastic: "usable",
        coated: "avoid",
      },
      bestFor: ["Manual curated pick"],
      avoidIf: ["Manual curated caveat"],
      notes: "Manual editorial note that must survive import.",
      communitySummary: "Manual community summary that must survive import.",
      sources: [
        {
          label: "Existing curated source",
          type: "official",
          url: "https://example.com/existing-source",
        },
      ],
      ...(data ?? {}),
    },
  };
}

describe("mouse skate research manifest validator", () => {
  it("validates the real 61-entry research manifest offline with zero blocking conflicts", async () => {
    const raw = JSON.parse(await readFile(MANIFEST_PATH, "utf8")) as unknown;
    const result = validateMouseSkateManifest(raw);

    expect(result.ok).toBe(true);
    expect(result.schemaErrors).toEqual([]);
    expect(result.conflicts).toEqual([]);
    expect(result.stats).toEqual({
      totalRecords: 61,
      existingTargets: 12,
      proposedNew: 49,
      brands: 15,
      unknownMaterial: 2,
      unknownShape: 0,
      ambiguousVariants: 2,
      identityDisambiguation: 5,
      unverifiedImages: 61,
      indiaRetailerLinks: 13,
    });

    const artisanRecords = result.manifest!.records.filter((r) =>
      r.proposedSlug.startsWith("artisan-mizugumo-futae-"),
    );
    expect(artisanRecords.map((r) => r.material)).toEqual(["pom", "pom"]);

    // Verify SKATE-02 invariants: no unsupported numerical ratings, all draft, no approved images.
    for (const record of result.manifest!.records) {
      expect(record.publicationStatus).toBe("draft");
      expect(record.performanceRatings).toBeNull();
      expect(record.image.rights).not.toBe("approved");
    }
  });

  it("detects duplicate proposed slugs, duplicate existing slugs, slug renames, and conflicting identities", async () => {
    const manifest = await loadRealManifest();
    const first = manifest.records[0];
    const second = manifest.records[2];

    const broken: MouseSkateResearchManifest = {
      ...manifest,
      records: [
        first,
        { ...second, proposedSlug: first.proposedSlug },
        { ...second, proposedSlug: "renamed-slug", existingSlug: first.existingSlug },
        { ...second, proposedSlug: "duplicate-identity-slug", brand: first.brand, name: first.name },
      ],
    };

    const result = validateMouseSkateManifest(broken);
    expect(result.ok).toBe(false);
    const codes = new Set(result.conflicts.map((conflict) => conflict.code));
    expect(codes.has("duplicate-proposed-slug")).toBe(true);
    expect(codes.has("duplicate-existing-slug")).toBe(true);
    expect(codes.has("slug-rename-disallowed")).toBe(true);
    expect(codes.has("duplicate-identity")).toBe(true);
  });
});

describe("mouse skate import planner", () => {
  it("preserves existing IDs, URLs, status, and manual edits while fixing Titanium U9 to UHMWPE", async () => {
    const manifest = await loadRealManifest();
    const existingTargets = manifest.records.filter((r) => r.existingSlug !== null);

    const existingRows: ExistingMouseSkateRecord[] = existingTargets.map((record, index) =>
      makeExistingRow({
        id: `legacy-custom-id-${index + 1}`,
        slug: record.existingSlug!,
        brand: record.brand,
        name:
          record.existingSlug === "xraypad-obsidian-pro-air-dots"
            ? "Obsidian Pro Air Dots"
            : record.name,
        material:
          record.existingSlug === "xraypad-titanium-u9-air-dots"
            ? "titanium"
            : record.material,
        shape: record.shape,
        status: "published",
        data:
          record.existingSlug === "xraypad-jade-speed-dots"
            ? {
                images: {
                  main: "https://res.cloudinary.com/demo/image/upload/v1/jade.webp",
                  rights: "original",
                },
              }
            : undefined,
      }),
    );

    const plan = planMouseSkateImport(manifest, existingRows);
    expect(plan.ok).toBe(true);
    expect(plan.counts).toMatchObject({
      total: 61,
      inserts: 49,
      updates: 12,
      skips: 0,
      conflicts: 0,
    });

    // Verify Titanium U9 classification correction + ID/status/editorial preservation
    const u9Update = plan.actions.find(
      (a) => a.action === "update" && a.slug === "xraypad-titanium-u9-air-dots",
    );
    expect(u9Update).toBeDefined();
    if (u9Update?.action === "update") {
      expect(u9Update.id).toBe("legacy-custom-id-6");
      expect(u9Update.status).toBe("published");
      expect(u9Update.data.material).toBe("uhmwpe");
      expect(u9Update.changes).toContain("material (titanium -> uhmwpe)");
      expect(u9Update.data.notes).toBe("Manual editorial note that must survive import.");
      expect(u9Update.data.communitySummary).toBe(
        "Manual community summary that must survive import.",
      );
      expect(u9Update.data.ratings?.speed).toBe(8.5);
      expect(u9Update.data.images?.main).toBeUndefined();
      expect(u9Update.data.images?.candidate?.assetUrl).toContain("jpgamingusa.com");
      expect(u9Update.data.availability?.retailers?.map((r) => r.name)).toContain("GenesisPC");
    }

    // Verify approved images.main on existing record is untouched while candidate is stored
    const jadeUpdate = plan.actions.find(
      (a) => a.action === "update" && a.slug === "xraypad-jade-speed-dots",
    );
    expect(jadeUpdate?.action).toBe("update");
    if (jadeUpdate?.action === "update") {
      expect(jadeUpdate.data.images?.main).toBe(
        "https://res.cloudinary.com/demo/image/upload/v1/jade.webp",
      );
      expect(jadeUpdate.data.images?.candidate?.rights).toBe("unverified");
    }

    // Verify naming mismatch warning preserved existing name
    const proAirUpdate = plan.actions.find(
      (a) => a.action === "update" && a.slug === "xraypad-obsidian-pro-air-dots",
    );
    expect(proAirUpdate?.action).toBe("update");
    if (proAirUpdate?.action === "update") {
      expect(proAirUpdate.name).toBe("Obsidian Pro Air Dots");
    }
    expect(
      plan.warnings.some(
        (w) => w.code === "naming-mismatch" && w.slug === "xraypad-obsidian-pro-air-dots",
      ),
    ).toBe(true);

    // Verify all 49 new inserts are drafts with null ratings and no unverified images.main
    const inserts = plan.actions.filter((a) => a.action === "insert");
    expect(inserts).toHaveLength(49);
    for (const insert of inserts) {
      expect(insert.status).toBe("draft");
      expect(insert.data.ratings).toBeNull();
      expect(insert.data.images?.main).toBeNull();
      const source = manifest.records.find((record) => record.proposedSlug === insert.slug);
      expect(source).toBeDefined();
      expect(insert.data.images?.candidate).toMatchObject({
        sourcePage: source!.image.sourcePage,
        assetUrl: source!.image.assetUrl,
        rights: source!.image.rights,
        status: source!.image.status,
      });
      expect(insert.data.images?.candidate?.attribution).toBe(source!.image.attribution ?? undefined);
    }

    // Verify idempotency: running planner again against post-import state yields 61 skips!
    const postImportRows: ExistingMouseSkateRecord[] = plan.actions
      .filter((a) => a.action === "insert" || a.action === "update")
      .map((a) => ({
        id: a.id,
        slug: a.slug,
        brand: a.brand,
        name: a.name,
        status: a.status,
        data: a.data as Record<string, unknown>,
      }));

    const secondPlan = planMouseSkateImport(manifest, postImportRows);
    expect(secondPlan.ok).toBe(true);
    expect(secondPlan.counts).toMatchObject({
      total: 61,
      inserts: 0,
      updates: 0,
      skips: 61,
      conflicts: 0,
    });
  });

  it("reports missing existingSlug as a conflict unless allowMissingExisting is enabled", async () => {
    const manifest = await loadRealManifest();

    const strictPlan = planMouseSkateImport(manifest, []);
    expect(strictPlan.ok).toBe(false);
    expect(strictPlan.counts.conflicts).toBe(12);
    expect(strictPlan.counts.inserts).toBe(49);
    expect(
      strictPlan.conflicts.every((conflict) => conflict.code === "missing-existing-slug"),
    ).toBe(true);

    const bootstrapPlan = planMouseSkateImport(manifest, [], {
      allowMissingExisting: true,
    });
    expect(bootstrapPlan.ok).toBe(true);
    expect(bootstrapPlan.counts.inserts).toBe(61);
    expect(bootstrapPlan.counts.conflicts).toBe(0);
  });

  it("detects material conflicts and cross-brand slug collisions", async () => {
    const manifest = await loadRealManifest();
    const subset: MouseSkateResearchManifest = {
      ...manifest,
      records: [manifest.records[0], manifest.records[2]], // jade-speed-dots (existing, ptfe) & jade-speed-donuts (new, Xraypad)
    };

    const existingRows: ExistingMouseSkateRecord[] = [
      makeExistingRow({
        id: "existing-jade",
        slug: "xraypad-jade-speed-dots",
        brand: "Xraypad",
        name: "Jade Speed Dots",
        material: "glass", // incompatible valid material!
      }),
      makeExistingRow({
        id: "other-brand-row",
        slug: "xraypad-jade-speed-donuts",
        brand: "OtherBrand",
        name: "Unrelated Product",
      }),
    ];

    const plan = planMouseSkateImport(subset, existingRows);
    expect(plan.ok).toBe(false);
    expect(plan.conflicts.map((c) => c.code)).toEqual([
      "material-conflict",
      "unexpected-slug-collision",
    ]);
  });

  it("refuses to normalize legacy titanium material when no official or store evidence is present", async () => {
    const manifest = await loadRealManifest();
    const u9 = manifest.records.find(
      (record) => record.existingSlug === "xraypad-titanium-u9-air-dots",
    )!;
    const unsupportedSubset: MouseSkateResearchManifest = {
      ...manifest,
      records: [
        {
          ...u9,
          sources: u9.sources.filter((source) => source.type === "reddit"),
        },
      ],
    };

    const existingRows: ExistingMouseSkateRecord[] = [
      makeExistingRow({
        id: "legacy-u9-id",
        slug: "xraypad-titanium-u9-air-dots",
        brand: "Xraypad",
        name: "Titanium U9 Air Dots",
        material: "titanium",
        shape: "dots",
      }),
    ];

    const plan = planMouseSkateImport(unsupportedSubset, existingRows);
    expect(plan.ok).toBe(false);
    expect(plan.conflicts).toHaveLength(1);
    expect(plan.conflicts[0]?.code).toBe("material-conflict");
    expect(plan.conflicts[0]?.message).toContain("without product-specific official or store evidence");
  });
});
