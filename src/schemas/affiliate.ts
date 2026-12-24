import { z } from "zod";
import { slugSchema } from "@/lib/validation/catalog";
import { AFFILIATE_PRODUCT_TYPES, AFFILIATE_REGIONS } from "@/lib/affiliates/types";
import { safeAffiliateUrl } from "@/lib/affiliates/urls";

export const affiliateHttpsUrlSchema = z
  .string()
  .trim()
  .refine((value) => Boolean(safeAffiliateUrl(value)), "Use an https:// URL without credentials.");

export const affiliateOfferWriteSchema = z.object({
  productType: z.enum(AFFILIATE_PRODUCT_TYPES),
  productSlug: slugSchema,
  region: z.enum(AFFILIATE_REGIONS),
  storeName: z.string().trim().min(1).max(120),
  affiliateUrl: affiliateHttpsUrlSchema,
  couponCode: z.string().trim().max(80).nullable().optional(),
  priceAmount: z.number().nonnegative().nullable().optional(),
  currency: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3}$/, "Use a 3-letter currency code.")
    .nullable()
    .optional(),
  priority: z.number().int().min(0).max(10_000).optional(),
  isActive: z.boolean().optional(),
});

export const affiliateOfferPatchSchema = affiliateOfferWriteSchema.partial();

export const affiliateStoreSettingsWriteSchema = z.object({
  storeName: z.string().trim().min(1).max(120),
  region: z.enum(AFFILIATE_REGIONS),
  currency: z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/),
  affiliateParamName: z
    .string()
    .trim()
    .max(40)
    .regex(/^[A-Za-z0-9._~-]*$/, "Use a simple query parameter name.")
    .nullable()
    .optional(),
  affiliateParamValue: z.string().trim().max(200).nullable().optional(),
  defaultCouponCode: z.string().trim().max(80).nullable().optional(),
});

export const affiliateBulkImportSchema = z.object({
  csv: z.string().min(1).max(200_000),
});

export const affiliateApplyTagSchema = z.object({
  storeName: z.string().trim().min(1).max(120),
});

export type AffiliateOfferWriteInput = z.infer<typeof affiliateOfferWriteSchema>;
export type AffiliateOfferPatchInput = z.infer<typeof affiliateOfferPatchSchema>;
export type AffiliateStoreSettingsWriteInput = z.infer<typeof affiliateStoreSettingsWriteSchema>;
