import { affiliateOfferWriteSchema } from "@/schemas/affiliate";
import { AFFILIATE_REGIONS } from "@/lib/affiliates/types";
import { z } from "zod";

export const REGIONAL_AFFILIATE_MANIFEST_PATH =
  "scripts/data/regional-affiliate-offers-2026-12-26.json";

const storeSettingSeedSchema = z.object({
  storeName: z.string().trim().min(1).max(120),
  region: z.enum(AFFILIATE_REGIONS),
  currency: z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/),
  affiliateParamName: z.string().trim().min(1).max(40),
});

export const regionalAffiliateManifestSchema = z.object({
  researchedAt: z.string().min(1),
  notes: z.array(z.string()).optional(),
  storeSettings: z.array(storeSettingSeedSchema).min(1),
  affiliateOffers: z.array(affiliateOfferWriteSchema).min(1),
  coverage: z.object({
    iems: z.array(z.string().min(1)).min(1),
    mousepads: z.array(z.string().min(1)).min(1),
    skates: z.array(z.string().min(1)).min(1),
  }),
});

export type RegionalAffiliateManifest = z.infer<typeof regionalAffiliateManifestSchema>;

export type RegionalAffiliateValidationResult = {
  ok: boolean;
  manifest?: RegionalAffiliateManifest;
  errors: string[];
};

const REQUIRED_REGIONS = ["US", "UK", "EU", "GLOBAL"] as const;

export function validateRegionalAffiliateManifest(
  raw: unknown,
): RegionalAffiliateValidationResult {
  const parsed = regionalAffiliateManifestSchema.safeParse(raw);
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
  const storeNames = new Set<string>();
  for (const store of manifest.storeSettings) {
    const key = store.storeName.toLowerCase();
    if (storeNames.has(key)) errors.push(`Duplicate store setting: ${store.storeName}`);
    storeNames.add(key);
    if (store.region === "IN") {
      errors.push(`Regional seed must not rewrite India store settings: ${store.storeName}`);
    }
  }

  const seenOffers = new Set<string>();
  const regionsByProduct = new Map<string, Set<string>>();
  for (const offer of manifest.affiliateOffers) {
    if (offer.region === "IN") {
      errors.push(
        `Regional seed must not include India offers: ${offer.productType}/${offer.productSlug}`,
      );
    }
    const key = `${offer.productType}/${offer.productSlug}/${offer.region}/${offer.storeName}`;
    if (seenOffers.has(key)) errors.push(`Duplicate offer: ${key}`);
    seenOffers.add(key);
    const productKey = `${offer.productType}/${offer.productSlug}`;
    const regions = regionsByProduct.get(productKey) ?? new Set<string>();
    regions.add(offer.region);
    regionsByProduct.set(productKey, regions);
  }

  const expected = [
    ...manifest.coverage.iems.map((slug) => `iem/${slug}`),
    ...manifest.coverage.mousepads.map((slug) => `mousepad/${slug}`),
    ...manifest.coverage.skates.map((slug) => `skate/${slug}`),
  ];
  for (const productKey of expected) {
    const regions = regionsByProduct.get(productKey);
    if (!regions) {
      errors.push(`Missing offers for ${productKey}`);
      continue;
    }
    for (const region of REQUIRED_REGIONS) {
      if (!regions.has(region)) errors.push(`${productKey} is missing a ${region} offer`);
    }
  }

  return errors.length
    ? { ok: false, errors, manifest }
    : { ok: true, errors: [], manifest };
}
