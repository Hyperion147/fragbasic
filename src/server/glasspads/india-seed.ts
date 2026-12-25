import { affiliateOfferWriteSchema } from "@/schemas/affiliate";
import {
  indiaAvailabilitySchema,
  mousepadSchema,
  type MousepadInput,
} from "@/schemas/mousepad";
import { z } from "zod";

export const INDIA_GLASSPAD_MANIFEST_PATH =
  "scripts/data/india-glasspads-2026-12-25.json";

const existingUpdateSchema = z.object({
  slug: z.string().min(1),
  priceInr: z.number().nonnegative(),
  india: indiaAvailabilitySchema,
  storeName: z.string().min(1),
  listingStore: z.string().min(1),
  url: z.string().url(),
  notes: z.string().min(1),
  variant: z.string(),
});

const listingSchema = z.object({
  slug: z.string().min(1),
  store: z.string().min(1),
  amount: z.number().nonnegative(),
  url: z.string().url(),
  variant: z.string(),
  inStock: z.boolean(),
});

const glasspadSeedRowSchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  brand: z.string().min(1),
  name: z.string().min(1),
  status: z.enum(["draft", "published"]),
  data: mousepadSchema,
});

export const indiaGlasspadManifestSchema = z.object({
  researchedAt: z.string().min(1),
  notes: z.array(z.string()).optional(),
  existingGlasspadSlugs: z.array(z.string().min(1)).min(1),
  glasspads: z.array(glasspadSeedRowSchema).min(1),
  affiliateOffers: z.array(affiliateOfferWriteSchema).min(1),
  existingUpdates: z.array(existingUpdateSchema),
  listings: z.array(listingSchema),
});

export type IndiaGlasspadManifest = z.infer<typeof indiaGlasspadManifestSchema>;
export type IndiaGlasspadSeedRow = z.infer<typeof glasspadSeedRowSchema>;
export type IndiaGlasspadExistingUpdate = z.infer<typeof existingUpdateSchema>;

export type IndiaGlasspadValidationResult = {
  ok: boolean;
  manifest?: IndiaGlasspadManifest;
  errors: string[];
};

export function validateIndiaGlasspadManifest(
  raw: unknown,
): IndiaGlasspadValidationResult {
  const parsed = indiaGlasspadManifestSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      errors: parsed.error.issues.map(
        (issue) => `${issue.path.join(".") || "manifest"}: ${issue.message}`,
      ),
    };
  }

  const manifest = parsed.data;
  const errors: string[] = [];
  const existing = new Set(manifest.existingGlasspadSlugs);
  const seen = new Set<string>();

  if (manifest.glasspads.length !== 21) {
    errors.push(`Expected 21 glasspad rows, found ${manifest.glasspads.length}.`);
  }

  for (const row of manifest.glasspads) {
    if (existing.has(row.slug)) {
      errors.push(`${row.slug}: duplicates an existing FragBasic glasspad.`);
    }
    if (seen.has(row.slug) || seen.has(row.id)) {
      errors.push(`${row.slug}: duplicate id or slug in the seed manifest.`);
    }
    seen.add(row.slug);
    seen.add(row.id);

    if (row.id !== row.slug || row.data.id !== row.slug || row.data.slug !== row.slug) {
      errors.push(`${row.slug}: id and slug must match.`);
    }
    if (row.brand !== row.data.brand || row.name !== row.data.name) {
      errors.push(`${row.slug}: column brand/name must match data.`);
    }
    if (row.data.category !== "glass" || row.data.surface !== "glass") {
      errors.push(`${row.slug}: glasspads must use glass category and surface.`);
    }
    if (row.status !== "draft") {
      errors.push(`${row.slug}: research imports seed as draft until editorial review.`);
    }
    if (row.data.images.main !== "/product-placeholder.svg") {
      errors.push(`${row.slug}: images.main must stay on the CMS placeholder until Cloudinary upload.`);
    }
  }

  const demon1 = manifest.glasspads.find((row) => row.slug === "yuki-aim-demon1");
  if (!demon1) {
    errors.push("yuki-aim-demon1: distinct Demon1 edition is missing.");
  } else if (existing.has("yuki-aim-monokuro") && demon1.slug === "yuki-aim-monokuro") {
    errors.push("yuki-aim-demon1: must not reuse the Monokuro slug.");
  }

  const glasspadSlugs = new Set(manifest.glasspads.map((row) => row.slug));
  const existingUpdateSlugs = new Set(manifest.existingUpdates.map((update) => update.slug));
  for (const offer of manifest.affiliateOffers) {
    if (offer.productType !== "mousepad" || offer.region !== "IN") {
      errors.push(
        `${offer.productSlug}: India glasspad offers must use productType mousepad and region IN.`,
      );
    }
    if (!glasspadSlugs.has(offer.productSlug) && !existingUpdateSlugs.has(offer.productSlug)) {
      errors.push(`${offer.productSlug}: affiliate offer does not match a seeded or updated glasspad.`);
    }
  }

  for (const update of manifest.existingUpdates) {
    if (!existing.has(update.slug)) {
      errors.push(`${update.slug}: existing-row update does not match a known glasspad.`);
    }
  }

  return { ok: errors.length === 0, manifest, errors };
}

export function applyExistingGlasspadIndiaUpdate(
  data: MousepadInput,
  update: IndiaGlasspadExistingUpdate,
): MousepadInput {
  const stores = new Set(data.availability.stores ?? []);
  stores.add(update.storeName);
  const sources = [...data.sources];
  if (!sources.some((source) => source.url === update.url)) {
    sources.push({
      label: `${update.storeName} ${data.brand} ${data.name} listing`,
      type: "store",
      url: update.url,
    });
  }

  return {
    ...data,
    price: { ...data.price, inr: update.priceInr },
    availability: {
      ...data.availability,
      india: update.india,
      stores: [...stores],
      notes: update.notes,
    },
    sources,
  };
}
