import { z } from "zod";
import { accessorySlugSchema, httpUrlSchema } from "@/lib/validation/catalog";
import {
  mouseSkateCanonicalMaterialSchema,
  mouseSkateConstructionSchema,
  mouseSkateImageRightsSchema,
  mouseSkatePerformanceProfileSchema,
  mouseSkateRatingsSchema,
  mouseSkateReviewCoverageSchema,
  mouseSkateShapeSchema,
  mouseSkateSourceTestingConditionsSchema,
  mouseSkateSourceTypeSchema,
  mouseSkateSpecsSchema,
  mouseSkateSurfaceFitMapSchema,
  mouseSkateSurfacePerformanceSchema,
} from "@/schemas/accessory";

const nonEmpty = z.string().trim().min(1);

export const manifestVariantSchema = z.object({
  diameterMm: z.number().positive().optional(),
  innerDiameterMm: z.number().positive().optional(),
  lengthMm: z.number().positive().optional(),
  widthMm: z.number().positive().optional(),
  thicknessMm: z.number().positive().optional(),
  quantity: z.number().int().positive().optional(),
  quantityNote: nonEmpty.optional(),
  sku: nonEmpty.optional(),
  color: nonEmpty.optional(),
  label: nonEmpty.optional(),
  compatibleMice: z.array(nonEmpty).optional(),
  notes: nonEmpty.optional(),
});

export const manifestSourceSchema = z.object({
  type: mouseSkateSourceTypeSchema,
  label: nonEmpty,
  url: httpUrlSchema,
  accessedAt: nonEmpty,
  note: nonEmpty.optional(),
  testingConditions: mouseSkateSourceTestingConditionsSchema.nullable().optional(),
});

export const manifestImageSchema = z.object({
  sourcePage: httpUrlSchema.nullable(),
  assetUrl: httpUrlSchema.nullable(),
  rights: mouseSkateImageRightsSchema,
  status: nonEmpty,
  assetRetrieval: nonEmpty,
  attribution: nonEmpty.nullable().optional(),
  copyrightHolder: nonEmpty.nullable().optional(),
  productCorrespondence: nonEmpty.nullable().optional(),
  verifiedAt: nonEmpty.nullable().optional(),
  notes: nonEmpty.nullable().optional(),
});

export const manifestPerformanceProfileSchema = mouseSkatePerformanceProfileSchema;

export const manifestRecordSchema = z.object({
  proposedSlug: accessorySlugSchema,
  existingSlug: accessorySlugSchema.nullable(),
  brand: nonEmpty,
  name: nonEmpty,
  series: nonEmpty.nullable().optional(),
  material: mouseSkateCanonicalMaterialSchema.nullable(),
  materialDetail: nonEmpty.nullable().optional(),
  shape: mouseSkateShapeSchema.nullable(),
  construction: mouseSkateConstructionSchema.nullable().optional(),
  variants: z.array(manifestVariantSchema),
  specs: mouseSkateSpecsSchema.nullable().optional(),
  description: z.string().nullable(),
  communitySummary: z.string().nullable(),
  reviewCoverage: mouseSkateReviewCoverageSchema,
  sources: z.array(manifestSourceSchema),
  image: manifestImageSchema,
  performanceRatings: mouseSkateRatingsSchema.nullable(),
  performanceProfile: manifestPerformanceProfileSchema.nullable().optional(),
  surfaceFit: mouseSkateSurfaceFitMapSchema.nullable().optional(),
  surfacePerformance: mouseSkateSurfacePerformanceSchema.nullable().optional(),
  bestFor: z.array(nonEmpty).optional(),
  avoidIf: z.array(nonEmpty).optional(),
  notes: z.string().nullable(),
  publicationStatus: z.literal("draft"),
});

export const mouseSkateResearchManifestSchema = z.object({
  format: z.literal("fragbasic-skate-research-v0.1"),
  researchedAt: nonEmpty,
  intent: nonEmpty,
  discovery: z
    .object({
      reference: httpUrlSchema.optional(),
      listedEntries: z.number().int().nonnegative().optional(),
      terms: httpUrlSchema.optional(),
      method: nonEmpty.optional(),
    })
    .optional(),
  records: z.array(manifestRecordSchema).min(1),
  summary: z
    .object({
      draftEntries: z.number().int().nonnegative(),
      existingEntriesToPatch: z.number().int().nonnegative(),
      proposedNewEntries: z.number().int().nonnegative(),
      brands: z.number().int().nonnegative(),
      preliminaryReviewSyntheses: z.number().int().nonnegative().optional(),
      reviewLinksToAssess: z.number().int().nonnegative().optional(),
      independentReviewNeeded: z.number().int().nonnegative().optional(),
      candidateSourcePages: z.number().int().nonnegative().optional(),
      exactAssetLinks: z.number().int().nonnegative().optional(),
      imageReturned: z.number().int().nonnegative().optional(),
      clearedForRedistribution: z.number().int().nonnegative().optional(),
    })
    .optional(),
  importRequirements: z.array(nonEmpty).optional(),
});

export type ManifestVariant = z.infer<typeof manifestVariantSchema>;
export type ManifestSource = z.infer<typeof manifestSourceSchema>;
export type ManifestRecord = z.infer<typeof manifestRecordSchema>;
export type MouseSkateResearchManifest = z.infer<
  typeof mouseSkateResearchManifestSchema
>;
