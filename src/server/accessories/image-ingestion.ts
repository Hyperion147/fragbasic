import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import { isCloudinaryConfigured, uploadImageToCloudinary } from "@/lib/cloudinary";
import { mouseSkateImagesSchema } from "@/schemas/accessory";
import { optimizeImageBuffer } from "@/lib/image-optimize";
import type {
  MouseSkateImageCandidate,
  MouseSkateImageRights,
  MouseSkateImages,
} from "@/types/accessory";

export const APPROVED_IMAGE_RIGHTS = new Set<MouseSkateImageRights>([
  "approved",
  "brand-provided",
  "original",
  "licensed",
]);

export type ImageIngestionStorage = "local" | "cloudinary" | "supabase";

export type SkateImageIngestionRecord = {
  slug: string;
  brand: string;
  name: string;
  images?: MouseSkateImages | null;
};

export type ImageIngestionResult =
  | {
      status: "skipped";
      slug: string;
      reason:
        | "existing-approved-image"
        | "unapproved-rights"
        | "missing-candidate-asset"
        | "duplicate-asset";
    }
  | {
      status: "planned" | "ingested";
      slug: string;
      stableId: string;
      url: string;
      width: number;
      height: number;
      sha256: string;
      nextImages: MouseSkateImages;
    };

export function isApprovedImageRights(
  rights?: MouseSkateImageRights | null,
): rights is MouseSkateImageRights {
  return Boolean(rights && APPROVED_IMAGE_RIGHTS.has(rights));
}

export function buildStableSkateImageId(slug: string, sha256: string) {
  return `${slug}-main-${sha256.slice(0, 12)}`;
}

export function shouldSkipExistingEditorialImage(images?: MouseSkateImages | null) {
  return Boolean(images?.main && isApprovedImageRights(images.rights));
}

export function isAuthorizedForIngestion(
  candidate?: MouseSkateImageCandidate | null,
): candidate is MouseSkateImageCandidate {
  if (!candidate) return false;
  return isApprovedImageRights(candidate.rights);
}

async function storeLocally({
  buffer,
  slug,
  stableId,
  extension,
  localRootDir,
}: {
  buffer: Buffer;
  slug: string;
  stableId: string;
  extension: string;
  localRootDir: string;
}) {
  const targetDir = path.join(localRootDir, slug);
  await mkdir(targetDir, { recursive: true });
  const fileName = `${stableId}.${extension}`;
  await writeFile(path.join(targetDir, fileName), buffer);
  return `/uploads/mouse-skates/${slug}/${fileName}`;
}

async function storeToSupabase({
  buffer,
  mimeType,
  extension,
  slug,
  stableId,
}: {
  buffer: Buffer;
  mimeType: string;
  extension: string;
  slug: string;
  stableId: string;
}) {
  const supabaseUrl = process.env.SUPABASE_URL?.replace(/\/$/, "");
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const bucket = process.env.SUPABASE_STORAGE_BUCKET ?? "mousepads";

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error("Supabase Storage is not configured");
  }

  const objectPath = `mouse-skates/${slug}/${stableId}.${extension}`;
  const response = await fetch(
    `${supabaseUrl}/storage/v1/object/${encodeURIComponent(bucket)}/${objectPath}`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${serviceRoleKey}`,
        apikey: serviceRoleKey,
        "Content-Type": mimeType,
        "x-upsert": "false",
      },
      body: new Uint8Array(buffer),
    },
  );

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(`Supabase Storage upload failed (${response.status}): ${detail}`);
  }

  return `${supabaseUrl}/storage/v1/object/public/${encodeURIComponent(bucket)}/${objectPath}`;
}

/**
 * Validates, optimizes, and ingests an authorized mouse skate image into
 * managed storage without overwriting existing approved editorial images or
 * duplicating identical assets.
 */
export async function ingestAuthorizedMouseSkateImage({
  skate,
  sourceBuffer,
  storage = "local",
  dryRun = true,
  localRootDir = path.resolve("public/uploads/mouse-skates"),
}: {
  skate: SkateImageIngestionRecord;
  sourceBuffer?: Buffer;
  storage?: ImageIngestionStorage;
  dryRun?: boolean;
  localRootDir?: string;
}): Promise<ImageIngestionResult> {
  if (shouldSkipExistingEditorialImage(skate.images)) {
    return { status: "skipped", slug: skate.slug, reason: "existing-approved-image" };
  }

  const candidate = skate.images?.candidate;
  if (!isAuthorizedForIngestion(candidate)) {
    return { status: "skipped", slug: skate.slug, reason: "unapproved-rights" };
  }

  if (!sourceBuffer) {
    if (!candidate.assetUrl) {
      return { status: "skipped", slug: skate.slug, reason: "missing-candidate-asset" };
    }
    throw new Error("sourceBuffer must be provided by the caller after fetching an authorized assetUrl");
  }

  const optimized = await optimizeImageBuffer(sourceBuffer);
  const stableId = buildStableSkateImageId(skate.slug, optimized.sha256);

  if (skate.images?.main?.includes(stableId)) {
    return { status: "skipped", slug: skate.slug, reason: "duplicate-asset" };
  }

  let url = `/uploads/mouse-skates/${skate.slug}/${stableId}.${optimized.extension}`;
  if (!dryRun) {
    if (storage === "local") {
      url = await storeLocally({
        buffer: optimized.buffer,
        slug: skate.slug,
        stableId,
        extension: optimized.extension,
        localRootDir,
      });
    } else if (storage === "cloudinary") {
      if (!isCloudinaryConfigured()) {
        throw new Error("Cloudinary is not configured");
      }
      const uploaded = await uploadImageToCloudinary({
        buffer: optimized.buffer,
        mimeType: optimized.mimeType,
        folder: `fragbasic/mouse-skates/${skate.slug}`,
        publicId: stableId,
        overwrite: false,
      });
      url = uploaded.url;
    } else {
      url = await storeToSupabase({
        buffer: optimized.buffer,
        mimeType: optimized.mimeType,
        extension: optimized.extension,
        slug: skate.slug,
        stableId,
      });
    }
  }

  const nextImages = mouseSkateImagesSchema.parse({
    ...skate.images,
    main: url,
    alt: skate.images?.alt ?? `${skate.brand} ${skate.name} mouse skates`,
    attribution: skate.images?.attribution ?? candidate.attribution ?? undefined,
    sourceUrl: skate.images?.sourceUrl ?? candidate.assetUrl ?? undefined,
    sourcePage: skate.images?.sourcePage ?? candidate.sourcePage ?? undefined,
    rights: candidate.rights,
    copyrightHolder: skate.images?.copyrightHolder ?? candidate.copyrightHolder ?? undefined,
    productCorrespondence:
      skate.images?.productCorrespondence ?? candidate.productCorrespondence ?? undefined,
    verifiedAt: skate.images?.verifiedAt ?? candidate.verifiedAt ?? undefined,
    candidate: {
      ...candidate,
      status: "ingested",
    },
  });

  return {
    status: dryRun ? "planned" : "ingested",
    slug: skate.slug,
    stableId,
    url,
    width: optimized.width,
    height: optimized.height,
    sha256: optimized.sha256,
    nextImages,
  };
}
