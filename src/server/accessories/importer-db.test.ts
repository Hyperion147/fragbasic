import { readFile } from "node:fs/promises";
import path from "node:path";
import { inArray } from "drizzle-orm";
import { describe, expect, it, test, vi } from "vitest";

import { resolveDisposableDatabaseTarget } from "@/db/disposable-test-db";
import { validateMouseSkateManifest } from "@/server/accessories/importer";
import type { MouseSkateInput } from "@/schemas/accessory";

// The shared catalog cache only exists inside Next.js; read the database here.
vi.mock("next/cache", () => ({ unstable_cache: (read: unknown) => read }));

const MANIFEST_PATH = path.resolve(
  "scripts/data/fragbasic-mouse-skates-research-v0.1.json",
);

const isDisposableDbConfigured =
  process.env.E2E_DATABASE === "1" && Boolean(process.env.DATABASE_URL);

describe("mouse skate importer database guard", () => {
  it("refuses remote or non-disposable databases before opening a transaction", () => {
    expect(() =>
      resolveDisposableDatabaseTarget(
        {
          E2E_DATABASE: "1",
          DATABASE_URL: "postgres://user:pass@db.prod.supabase.co:5432/postgres",
        },
        { urlEnvVar: "DATABASE_URL", testLabel: "Mouse skate import" },
      ),
    ).toThrow(/non-local or unsupported/);

    expect(() =>
      resolveDisposableDatabaseTarget(
        {
          DATABASE_URL: "postgres://fragbasic:pw@127.0.0.1:55432/fragbasic_test",
        },
        { urlEnvVar: "DATABASE_URL", testLabel: "Mouse skate import" },
      ),
    ).toThrow(/E2E_DATABASE=1/);
  });
});

test.skipIf(!isDisposableDbConfigured)(
  "applies research manifest transactionally with rollback, ID/editorial preservation, idempotency, and draft isolation",
  async () => {
    const { db } = await import("@/db");
    const { mouseSkates } = await import("@/db/schema");
    const { applyMouseSkateImport, runMouseSkateImportDryRun } = await import(
      "@/server/accessories/importer-db"
    );
    const { getCatalogHealth } = await import("@/server/catalog/health");
    const { getCatalogSitemap } = await import("@/server/catalog/sitemap");
    const { buildPublicSearchIndex } = await import("@/server/catalog/search");
    const { getPublicMouseSkates, getPublicMouseSkateBySlug } = await import(
      "@/server/catalog/accessories"
    );

    const raw = JSON.parse(await readFile(MANIFEST_PATH, "utf8")) as unknown;
    const validation = validateMouseSkateManifest(raw);
    expect(validation.ok).toBe(true);
    const manifest = validation.manifest!;

    const allTargetSlugs = manifest.records.map(
      (record) => record.existingSlug ?? record.proposedSlug,
    );
    const existingRecords = manifest.records.filter((r) => r.existingSlug !== null);

    // Clean any leftovers for these slugs before starting.
    await db.delete(mouseSkates).where(inArray(mouseSkates.slug, allTargetSlugs));

    const seededIds: string[] = [];
    try {
      // Seed the 12 existing published records with custom IDs and manual editorial text,
      // including legacy Titanium U9 misclassified as "titanium".
      for (const [index, record] of existingRecords.entries()) {
        const customId = `legacy-skate-id-${index + 1}`;
        seededIds.push(customId);
        const legacyData = {
          id: customId,
          slug: record.existingSlug!,
          brand: record.brand,
          name: record.name,
          series: "Curated Series",
          material:
            record.existingSlug === "xraypad-titanium-u9-air-dots"
              ? "titanium"
              : record.material,
          shape: record.shape,
          ratings: {
            speed: 8.0,
            control: 6.5,
            stoppingPower: 6.0,
            smoothness: 8.5,
            noiseControl: 7.5,
            durability: 8.0,
            glassCompatibility: 7.0,
            ratingConfidence: "community",
          },
          surfaceFit: {
            cloth: "excellent",
            hybrid: "good",
            glass: "good",
            plastic: "usable",
            coated: "avoid",
          },
          bestFor: ["Curated editorial recommendation"],
          avoidIf: ["Curated editorial warning"],
          notes: `Manual editorial note for ${record.existingSlug}`,
          communitySummary: `Manual community summary for ${record.existingSlug}`,
          sources: [
            {
              label: "Legacy official source",
              type: "official",
              url: `https://example.com/${record.existingSlug}`,
            },
          ],
          ...(record.existingSlug === "xraypad-jade-speed-dots"
            ? {
                images: {
                  main: "https://res.cloudinary.com/demo/image/upload/v1/jade-approved.webp",
                  rights: "original",
                },
              }
            : {}),
        };

        await db.insert(mouseSkates).values({
          id: customId,
          slug: record.existingSlug!,
          brand: record.brand,
          name: record.name,
          status: "published",
          data: legacyData as unknown as MouseSkateInput,
        });
      }

      // 0. Pre-import catalog health check must pass (0 errors) while warning on legacy titanium.
      const preImportHealth = await getCatalogHealth();
      const preAccessories = preImportHealth.modules.find((m) => m.module === "accessories");
      expect(preAccessories?.errorCount).toBe(0);
      expect(preAccessories?.warningCount).toBe(1);
      expect(
        preImportHealth.issues.some(
          (issue) =>
            issue.level === "warning" &&
            issue.slug === "xraypad-titanium-u9-air-dots" &&
            issue.message.includes('Legacy "titanium"'),
        ),
      ).toBe(true);

      // 1. Dry run reports 49 inserts, 12 updates, 0 skips, 0 conflicts and mutates nothing.
      const dryRun = await runMouseSkateImportDryRun(manifest);
      expect(dryRun.ok).toBe(true);
      expect(dryRun.counts).toMatchObject({
        total: 61,
        inserts: 49,
        updates: 12,
        skips: 0,
        conflicts: 0,
      });

      const afterDryRun = await db
        .select()
        .from(mouseSkates)
        .where(inArray(mouseSkates.slug, allTargetSlugs));
      expect(afterDryRun).toHaveLength(12);

      // 2. Rollback verification: an error inside the transaction rolls back EVERY insert & update.
      await expect(
        applyMouseSkateImport(manifest, {
          onBeforeCommit: async () => {
            throw new Error("Simulated mid-import database failure");
          },
        }),
      ).rejects.toThrow("Simulated mid-import database failure");

      const afterRollback = await db
        .select()
        .from(mouseSkates)
        .where(inArray(mouseSkates.slug, allTargetSlugs));
      expect(afterRollback).toHaveLength(12);
      const rolledBackU9 = afterRollback.find(
        (row) => row.slug === "xraypad-titanium-u9-air-dots",
      );
      expect((rolledBackU9?.data as Record<string, unknown>).material).toBe("titanium");

      // 3. Apply import cleanly inside serialized catalog transaction.
      const applied = await applyMouseSkateImport(manifest);
      expect(applied.applied).toBe(true);
      expect(applied.insertedIds).toHaveLength(49);
      expect(applied.updatedIds).toHaveLength(12);

      const afterApply = await db
        .select()
        .from(mouseSkates)
        .where(inArray(mouseSkates.slug, allTargetSlugs));
      expect(afterApply).toHaveLength(61);

      const publishedRows = afterApply.filter((row) => row.status === "published");
      const draftRows = afterApply.filter((row) => row.status === "draft");
      expect(publishedRows).toHaveLength(12);
      expect(draftRows).toHaveLength(49);

      // Verify ID, status, editorial preservation & Titanium U9 material fix.
      const patchedU9 = afterApply.find(
        (row) => row.slug === "xraypad-titanium-u9-air-dots",
      )!;
      expect(seededIds).toContain(patchedU9.id);
      expect(patchedU9.status).toBe("published");
      expect(patchedU9.data.material).toBe("uhmwpe");
      expect(patchedU9.data.notes).toBe(
        "Manual editorial note for xraypad-titanium-u9-air-dots",
      );
      expect(patchedU9.data.communitySummary).toBe(
        "Manual community summary for xraypad-titanium-u9-air-dots",
      );
      expect(patchedU9.data.ratings?.speed).toBe(8.0);
      expect(patchedU9.data.images?.main).toBeUndefined();
      expect(patchedU9.data.images?.candidate?.rights).toBe("unverified");

      // Verify existing approved image on Jade was preserved.
      const patchedJade = afterApply.find(
        (row) => row.slug === "xraypad-jade-speed-dots",
      )!;
      expect(patchedJade.data.images?.main).toBe(
        "https://res.cloudinary.com/demo/image/upload/v1/jade-approved.webp",
      );

      // Verify every newly inserted draft has null ratings and no unverified images.main.
      for (const draft of draftRows) {
        expect(draft.data.ratings).toBeNull();
        expect(draft.data.images?.main).toBeNull();
      }

      // 4. Idempotency: re-applying produces 0 inserts, 0 updates, 61 skips.
      const secondApply = await applyMouseSkateImport(manifest);
      expect(secondApply.applied).toBe(true);
      expect(secondApply.insertedIds).toHaveLength(0);
      expect(secondApply.updatedIds).toHaveLength(0);
      expect(secondApply.plan.counts).toMatchObject({
        total: 61,
        inserts: 0,
        updates: 0,
        skips: 61,
        conflicts: 0,
      });

      // 5. Draft isolation across public readers, sitemap, and search index.
      const publicSkates = await getPublicMouseSkates();
      const publicSlugs = new Set(publicSkates.map((skate) => skate.slug));
      for (const draft of draftRows) {
        expect(publicSlugs.has(draft.slug)).toBe(false);
        expect(await getPublicMouseSkateBySlug(draft.slug)).toBeNull();
      }
      for (const existing of existingRecords) {
        expect(publicSlugs.has(existing.existingSlug!)).toBe(true);
      }

      const sitemapUrls = new Set((await getCatalogSitemap()).map((entry) => entry.url));
      expect(
        sitemapUrls.has("https://fragbasic.fun/accessories/mouse-skates/xraypad-jade-speed-dots"),
      ).toBe(true);
      expect(
        sitemapUrls.has("https://fragbasic.fun/accessories/mouse-skates/xraypad-jade-speed-donuts"),
      ).toBe(false);

      const searchItems = await buildPublicSearchIndex();
      expect(
        searchItems.some((item) => item.id === "skate-xraypad-jade-speed-donuts"),
      ).toBe(false);
      expect(
        searchItems.some((item) => item.id === "skate-xraypad-titanium-u9-air-dots"),
      ).toBe(true);

      // 6. Catalog health check passes cleanly on all 61 records!
      const health = await getCatalogHealth();
      const accessoriesReport = health.modules.find((m) => m.module === "accessories");
      expect(accessoriesReport?.errorCount).toBe(0);
      expect(accessoriesReport?.warningCount).toBe(0);
    } finally {
      await db.delete(mouseSkates).where(inArray(mouseSkates.slug, allTargetSlugs));
    }
  },
);
