import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import sharp from "sharp";
import { describe, expect, it } from "vitest";

import { ingestAuthorizedMouseSkateImage } from "@/server/accessories/image-ingestion";

async function makeSyntheticPng(width: number, height: number) {
  return sharp({
    create: {
      width,
      height,
      channels: 4,
      background: { r: 139, g: 92, b: 246, alpha: 1 },
    },
  })
    .png()
    .toBuffer();
}

describe("mouse skate managed image ingestion", () => {
  it("skips unverified and restricted image candidates", async () => {
    const buffer = await makeSyntheticPng(400, 300);

    const unverified = await ingestAuthorizedMouseSkateImage({
      skate: {
        slug: "artisan-mizugumo-futae-p8",
        brand: "Artisan",
        name: "Mizugumo Futae-P8",
        images: {
          main: null,
          candidate: {
            sourcePage: "https://artisan-jp.com/global/mizugumo-futae-p8",
            assetUrl: "https://jpgamingusa.com/cdn/shop/files/MizugumoFutae1.png",
            rights: "unverified",
            status: "needs_variant_check_and_permission",
          },
        },
      },
      sourceBuffer: buffer,
      dryRun: false,
    });

    expect(unverified).toEqual({
      status: "skipped",
      slug: "artisan-mizugumo-futae-p8",
      reason: "unapproved-rights",
    });

    const restricted = await ingestAuthorizedMouseSkateImage({
      skate: {
        slug: "test-restricted",
        brand: "Test",
        name: "Restricted",
        images: {
          main: null,
          candidate: {
            rights: "restricted",
          },
        },
      },
      sourceBuffer: buffer,
      dryRun: false,
    });

    expect(restricted).toEqual({
      status: "skipped",
      slug: "test-restricted",
      reason: "unapproved-rights",
    });
  });

  it("never overwrites an existing approved editorial image", async () => {
    const buffer = await makeSyntheticPng(400, 300);

    const result = await ingestAuthorizedMouseSkateImage({
      skate: {
        slug: "xraypad-jade-speed-dots",
        brand: "Xraypad",
        name: "Jade Speed Dots",
        images: {
          main: "https://res.cloudinary.com/demo/image/upload/v1/editorial.webp",
          rights: "approved",
          candidate: {
            assetUrl: "https://example.com/new.png",
            rights: "brand-provided",
          },
        },
      },
      sourceBuffer: buffer,
      dryRun: false,
    });

    expect(result).toEqual({
      status: "skipped",
      slug: "xraypad-jade-speed-dots",
      reason: "existing-approved-image",
    });
  });

  it("rejects invalid non-image content", async () => {
    await expect(
      ingestAuthorizedMouseSkateImage({
        skate: {
          slug: "pmm-smoothies",
          brand: "PMM",
          name: "Smoothies",
          images: {
            main: null,
            candidate: {
              assetUrl: "https://pmm.gg/cdn/shop/files/Smoothies.png",
              rights: "brand-provided",
            },
          },
        },
        sourceBuffer: Buffer.from("not-an-image"),
        dryRun: true,
      }),
    ).rejects.toThrow();
  });

  it("optimizes authorized assets, preserves proportions, writes stable IDs, and deduplicates", async () => {
    const tempRoot = await mkdtemp(path.join(os.tmpdir(), "fragbasic-skate-img-"));
    try {
      const buffer = await makeSyntheticPng(1600, 800);
      const skate = {
        slug: "pmm-smoothies",
        brand: "PMM",
        name: "Smoothies",
        images: {
          main: null,
          candidate: {
            sourcePage: "https://pmm.gg/products/smoothies",
            assetUrl: "https://pmm.gg/cdn/shop/files/Smoothies.png",
            rights: "brand-provided" as const,
            attribution: "PMM press kit",
            copyrightHolder: "PMM (Penta Mountain Mods)",
            productCorrespondence: "Exact product photo for PMM Smoothies",
            verifiedAt: "2026-12-18",
          },
        },
      };

      const ingested = await ingestAuthorizedMouseSkateImage({
        skate,
        sourceBuffer: buffer,
        storage: "local",
        dryRun: false,
        localRootDir: tempRoot,
      });

      expect(ingested.status).toBe("ingested");
      if (ingested.status !== "ingested") throw new Error("Expected ingested status");

      expect(ingested.width).toBe(1600);
      expect(ingested.height).toBe(800);
      expect(ingested.stableId).toMatch(/^pmm-smoothies-main-[0-9a-f]{12}$/);
      expect(ingested.url).toBe(`/uploads/mouse-skates/pmm-smoothies/${ingested.stableId}.webp`);
      expect(ingested.nextImages.rights).toBe("brand-provided");
      expect(ingested.nextImages.attribution).toBe("PMM press kit");
      expect(ingested.nextImages.copyrightHolder).toBe("PMM (Penta Mountain Mods)");
      expect(ingested.nextImages.sourcePage).toBe("https://pmm.gg/products/smoothies");
      expect(ingested.nextImages.sourceUrl).toBe("https://pmm.gg/cdn/shop/files/Smoothies.png");
      expect(ingested.nextImages.verifiedAt).toBe("2026-12-18");

      const writtenBytes = await readFile(
        path.join(tempRoot, "pmm-smoothies", `${ingested.stableId}.webp`),
      );
      const writtenMeta = await sharp(writtenBytes).metadata();
      expect(writtenMeta.format).toBe("webp");
      expect(writtenMeta.width).toBe(1600);
      expect(writtenMeta.height).toBe(800);

      // Re-ingesting the same asset avoids duplicate uploads.
      const duplicate = await ingestAuthorizedMouseSkateImage({
        skate: {
          ...skate,
          images: {
            ...ingested.nextImages,
            rights: null,
          },
        },
        sourceBuffer: buffer,
        storage: "local",
        dryRun: false,
        localRootDir: tempRoot,
      });

      expect(duplicate).toEqual({
        status: "skipped",
        slug: "pmm-smoothies",
        reason: "duplicate-asset",
      });
    } finally {
      await rm(tempRoot, { recursive: true, force: true });
    }
  });
});
