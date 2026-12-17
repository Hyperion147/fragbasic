import { z } from "zod";
import {
  accessorySlugSchema,
  httpUrlSchema,
  imagePathSchema,
} from "@/lib/validation/catalog";

const nonEmpty = z.string().trim().min(1);
const optionalScore = z.number().min(0).max(10).nullable().optional();

export const mouseSkateCanonicalMaterialSchema = z.enum([
  "ptfe",
  "hardened-ptfe",
  "uhmwpe",
  "pom",
  "glass",
  "ceramic",
  "sapphire",
  "composite",
]);

/**
 * Retains legacy "titanium" so existing persisted rows remain readable and
 * editable in the public catalog, CMS, and `db:check` prior to evidence-backed
 * migration (e.g. Xraypad Titanium U9 -> "uhmwpe").
 */
export const mouseSkateMaterialSchema = z.enum([
  ...mouseSkateCanonicalMaterialSchema.options,
  "titanium",
]);

export const mouseSkateShapeSchema = z.enum([
  "dots",
  "donuts",
  "pills",
  "mouse-specific",
]);

export const mouseSkateSurfaceFitSchema = z.enum([
  "excellent",
  "good",
  "usable",
  "avoid",
  "unknown",
]);

export const mouseSkateSurfaceTypeSchema = z.enum([
  "cloth",
  "hybrid",
  "glass",
  "plastic",
  "coated",
  "hard",
]);

export const mouseSkateEdgeProfileSchema = z.enum([
  "rounded",
  "curved",
  "flat",
  "beveled",
  "unknown",
]);

export const mouseSkateRatingConfidenceSchema = z.enum([
  "official",
  "community",
  "personal-tested",
  "preliminary",
  "estimated",
  "unrated",
]);

export const mouseSkateImageRightsSchema = z.enum([
  "approved",
  "brand-provided",
  "original",
  "licensed",
  "unverified",
  "restricted",
]);

export const mouseSkateIndiaAvailabilitySchema = z.enum([
  "available",
  "limited",
  "import-only",
  "unavailable",
  "unknown",
]);

export const mouseSkateSourceTypeSchema = z.enum([
  "official",
  "store",
  "reddit",
  "review",
  "personal",
]);

export const mouseSkateReviewCoverageSchema = z.enum([
  "verified",
  "preliminary-review-synthesis",
  "review-link-needs-assessment",
  "independent-review-needed",
  "legacy-unverified",
]);

export const mouseSkateResearchConfidenceSchema = z.enum([
  "high",
  "medium",
  "low",
  "unverified",
]);

export const mouseSkateResearchCompletenessSchema = z.enum([
  "complete",
  "partial",
  "stub",
  "needs-identity-verification",
]);

export const mouseSkateConstructionSchema = z.object({
  edgeProfile: mouseSkateEdgeProfileSchema.nullable().optional(),
  dampingLayer: nonEmpty.nullable().optional(),
  coreReinforcement: nonEmpty.nullable().optional(),
  surfaceFinish: nonEmpty.nullable().optional(),
  layers: z.number().int().positive().nullable().optional(),
  protectiveFilm: z.boolean().nullable().optional(),
  notes: nonEmpty.nullable().optional(),
});

export const mouseSkateVariantSchema = z.object({
  label: nonEmpty.nullable().optional(),
  sku: nonEmpty.nullable().optional(),
  diameterMm: z.number().positive().nullable().optional(),
  innerDiameterMm: z.number().positive().nullable().optional(),
  lengthMm: z.number().positive().nullable().optional(),
  widthMm: z.number().positive().nullable().optional(),
  thicknessMm: z.number().positive().nullable().optional(),
  thicknessToleranceMm: z.number().nonnegative().nullable().optional(),
  quantity: z.number().int().positive().nullable().optional(),
  quantityNote: nonEmpty.nullable().optional(),
  color: nonEmpty.nullable().optional(),
  compatibleMice: z.array(nonEmpty).optional(),
  notes: nonEmpty.nullable().optional(),
});

export const mouseSkateImageCandidateSchema = z.object({
  sourcePage: httpUrlSchema.nullable().optional(),
  assetUrl: httpUrlSchema.nullable().optional(),
  rights: mouseSkateImageRightsSchema.default("unverified"),
  status: nonEmpty.nullable().optional(),
  assetRetrieval: nonEmpty.nullable().optional(),
  attribution: nonEmpty.nullable().optional(),
  copyrightHolder: nonEmpty.nullable().optional(),
  productCorrespondence: nonEmpty.nullable().optional(),
  verifiedAt: nonEmpty.nullable().optional(),
  notes: nonEmpty.nullable().optional(),
});

export const mouseSkateGalleryImageSchema = z.object({
  url: imagePathSchema,
  alt: nonEmpty.nullable().optional(),
  attribution: nonEmpty.nullable().optional(),
});

export const mouseSkateImagesSchema = z.object({
  main: imagePathSchema.nullable().optional(),
  alt: nonEmpty.nullable().optional(),
  attribution: nonEmpty.nullable().optional(),
  sourceUrl: httpUrlSchema.nullable().optional(),
  sourcePage: httpUrlSchema.nullable().optional(),
  rights: mouseSkateImageRightsSchema.nullable().optional(),
  copyrightHolder: nonEmpty.nullable().optional(),
  productCorrespondence: nonEmpty.nullable().optional(),
  verifiedAt: nonEmpty.nullable().optional(),
  gallery: z.array(mouseSkateGalleryImageSchema).optional(),
  candidate: mouseSkateImageCandidateSchema.nullable().optional(),
});

export const mouseSkateSpecsSchema = z.object({
  officialDescription: nonEmpty.nullable().optional(),
  recommendedSurfaces: z.array(mouseSkateSurfaceTypeSchema).optional(),
  discouragedSurfaces: z.array(mouseSkateSurfaceTypeSchema).optional(),
  packagingNotes: nonEmpty.nullable().optional(),
  manufacturerUrl: httpUrlSchema.nullable().optional(),
});

export const mouseSkatePerformanceEvidenceBasisSchema = z.enum([
  "measured",
  "reviewer-consensus",
  "community-impressions",
  "manufacturer-claimed",
  "mixed",
  "insufficient",
]);

export const mouseSkatePerformanceProfileSchema = z.object({
  initialFriction: nonEmpty.nullable().optional(),
  dynamicFriction: nonEmpty.nullable().optional(),
  glide: nonEmpty.nullable().optional(),
  stoppingControl: nonEmpty.nullable().optional(),
  smoothness: nonEmpty.nullable().optional(),
  noise: nonEmpty.nullable().optional(),
  breakIn: nonEmpty.nullable().optional(),
  durability: nonEmpty.nullable().optional(),
  clothSuitability: nonEmpty.nullable().optional(),
  glassSuitability: nonEmpty.nullable().optional(),
  evidenceBasis: mouseSkatePerformanceEvidenceBasisSchema.nullable().optional(),
});

export const mouseSkateRatingsSchema = z.object({
  speed: optionalScore,
  control: optionalScore,
  stoppingPower: optionalScore,
  smoothness: optionalScore,
  noiseControl: optionalScore,
  durability: optionalScore,
  glassCompatibility: optionalScore,
  ratingConfidence: mouseSkateRatingConfidenceSchema.nullable().optional(),
});

export const mouseSkateSurfaceFitMapSchema = z.object({
  cloth: mouseSkateSurfaceFitSchema.nullable().optional(),
  hybrid: mouseSkateSurfaceFitSchema.nullable().optional(),
  glass: mouseSkateSurfaceFitSchema.nullable().optional(),
  plastic: mouseSkateSurfaceFitSchema.nullable().optional(),
  coated: mouseSkateSurfaceFitSchema.nullable().optional(),
});

export const mouseSkateSurfacePerformanceEntrySchema = z.object({
  fit: mouseSkateSurfaceFitSchema.nullable().optional(),
  speed: optionalScore,
  control: optionalScore,
  stoppingPower: optionalScore,
  smoothness: optionalScore,
  noiseControl: optionalScore,
  durability: optionalScore,
  summary: nonEmpty.nullable().optional(),
  testingConditions: nonEmpty.nullable().optional(),
});

export const mouseSkateSurfacePerformanceSchema = z.object({
  cloth: mouseSkateSurfacePerformanceEntrySchema.nullable().optional(),
  hybrid: mouseSkateSurfacePerformanceEntrySchema.nullable().optional(),
  glass: mouseSkateSurfacePerformanceEntrySchema.nullable().optional(),
});

export const mouseSkateRetailerSchema = z.object({
  name: nonEmpty,
  region: z.enum(["india", "global", "us", "eu", "jp", "au", "other"]).default("india"),
  url: httpUrlSchema.optional(),
  priceInr: z.number().nonnegative().nullable().optional(),
  priceUsd: z.number().nonnegative().nullable().optional(),
  inStock: z.boolean().nullable().optional(),
  checkedAt: nonEmpty.nullable().optional(),
  notes: nonEmpty.nullable().optional(),
});

export const mouseSkateAvailabilitySchema = z.object({
  global: z.boolean().nullable().optional(),
  india: mouseSkateIndiaAvailabilitySchema.nullable().optional(),
  priceInr: z.number().nonnegative().nullable().optional(),
  priceUsd: z.number().nonnegative().nullable().optional(),
  retailers: z.array(mouseSkateRetailerSchema).optional(),
  notes: nonEmpty.nullable().optional(),
});

export const mouseSkateSourceTestingConditionsSchema = z.object({
  pad: nonEmpty.nullable().optional(),
  surfaceType: z
    .enum(["cloth", "hybrid", "glass", "plastic", "coated", "mixed", "unknown"])
    .nullable()
    .optional(),
  mouse: nonEmpty.nullable().optional(),
  dotCount: z.number().int().positive().nullable().optional(),
  duration: nonEmpty.nullable().optional(),
  disclosure: nonEmpty.nullable().optional(),
});

export const mouseSkateSourceSchema = z.object({
  label: nonEmpty,
  type: mouseSkateSourceTypeSchema,
  url: httpUrlSchema.optional(),
  accessedAt: nonEmpty.nullable().optional(),
  testingConditions: mouseSkateSourceTestingConditionsSchema.nullable().optional(),
  note: nonEmpty.nullable().optional(),
});

export const mouseSkateResearchSchema = z.object({
  reviewCoverage: mouseSkateReviewCoverageSchema.nullable().optional(),
  confidence: mouseSkateResearchConfidenceSchema.nullable().optional(),
  completeness: mouseSkateResearchCompletenessSchema.nullable().optional(),
  manifestFormat: nonEmpty.nullable().optional(),
  researchedAt: nonEmpty.nullable().optional(),
  unresolvedQuestions: z.array(nonEmpty).optional(),
  verifiedFields: z.array(nonEmpty).optional(),
});

export const mouseSkateVisualSchema = z.object({
  colorName: nonEmpty,
  primaryHex: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  secondaryHex: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  textHex: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
});

export const mouseSkateSchema = z.object({
  id: nonEmpty,
  slug: accessorySlugSchema,
  brand: nonEmpty,
  name: nonEmpty,
  series: nonEmpty.nullable().optional(),
  familySlug: accessorySlugSchema.nullable().optional(),
  aliases: z.array(nonEmpty).optional(),
  material: mouseSkateMaterialSchema.nullable().optional(),
  materialDetail: nonEmpty.nullable().optional(),
  shape: mouseSkateShapeSchema.nullable().optional(),
  construction: mouseSkateConstructionSchema.nullable().optional(),
  thicknessMm: z.number().nonnegative().nullable().optional(),
  diameterMm: z.number().nonnegative().nullable().optional(),
  quantity: nonEmpty.nullable().optional(),
  variants: z.array(mouseSkateVariantSchema).optional(),
  colors: z.array(nonEmpty).optional(),
  visual: mouseSkateVisualSchema.nullable().optional(),
  images: mouseSkateImagesSchema.nullable().optional(),
  description: z.string().nullable().optional(),
  specs: mouseSkateSpecsSchema.nullable().optional(),
  ratings: mouseSkateRatingsSchema.nullable().optional(),
  performanceProfile: mouseSkatePerformanceProfileSchema.nullable().optional(),
  surfaceFit: mouseSkateSurfaceFitMapSchema.nullable().optional(),
  surfacePerformance: mouseSkateSurfacePerformanceSchema.nullable().optional(),
  availability: mouseSkateAvailabilitySchema.nullable().optional(),
  bestFor: z.array(z.string()).default([]),
  avoidIf: z.array(z.string()).default([]),
  notes: z.string().nullable().optional(),
  communitySummary: z.string().nullable().optional(),
  sources: z.array(mouseSkateSourceSchema).default([]),
  research: mouseSkateResearchSchema.nullable().optional(),
});

export const mouseSkateWriteSchema = z.object({
  status: z.enum(["draft", "published"]).default("published"),
  data: mouseSkateSchema,
});

export type MouseSkateInput = z.infer<typeof mouseSkateSchema>;
export type MouseSkateWriteInput = z.infer<typeof mouseSkateWriteSchema>;
