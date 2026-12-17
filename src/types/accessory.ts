import type { z } from "zod";
import type {
  mouseSkateAvailabilitySchema,
  mouseSkateConstructionSchema,
  mouseSkateEdgeProfileSchema,
  mouseSkateImageCandidateSchema,
  mouseSkateImageRightsSchema,
  mouseSkateImagesSchema,
  mouseSkateIndiaAvailabilitySchema,
  mouseSkateMaterialSchema,
  mouseSkatePerformanceEvidenceBasisSchema,
  mouseSkatePerformanceProfileSchema,
  mouseSkateRatingConfidenceSchema,
  mouseSkateRatingsSchema,
  mouseSkateResearchCompletenessSchema,
  mouseSkateResearchConfidenceSchema,
  mouseSkateResearchSchema,
  mouseSkateRetailerSchema,
  mouseSkateReviewCoverageSchema,
  mouseSkateSchema,
  mouseSkateShapeSchema,
  mouseSkateSourceSchema,
  mouseSkateSourceTestingConditionsSchema,
  mouseSkateSourceTypeSchema,
  mouseSkateSpecsSchema,
  mouseSkateSurfaceFitMapSchema,
  mouseSkateSurfaceFitSchema,
  mouseSkateSurfacePerformanceEntrySchema,
  mouseSkateSurfacePerformanceSchema,
  mouseSkateSurfaceTypeSchema,
  mouseSkateVariantSchema,
  mouseSkateVisualSchema,
} from "@/schemas/accessory";

export type MouseSkateMaterial = z.infer<typeof mouseSkateMaterialSchema>;
export type MouseSkatePerformanceEvidenceBasis = z.infer<
  typeof mouseSkatePerformanceEvidenceBasisSchema
>;
export type MouseSkatePerformanceProfile = z.infer<
  typeof mouseSkatePerformanceProfileSchema
>;
export type MouseSkateShape = z.infer<typeof mouseSkateShapeSchema>;
export type MouseSkateSurfaceFit = z.infer<typeof mouseSkateSurfaceFitSchema>;
export type MouseSkateSurfaceType = z.infer<typeof mouseSkateSurfaceTypeSchema>;
export type MouseSkateEdgeProfile = z.infer<typeof mouseSkateEdgeProfileSchema>;
export type MouseSkateRatingConfidence = z.infer<typeof mouseSkateRatingConfidenceSchema>;
export type MouseSkateImageRights = z.infer<typeof mouseSkateImageRightsSchema>;
export type MouseSkateIndiaAvailability = z.infer<typeof mouseSkateIndiaAvailabilitySchema>;
export type MouseSkateSourceType = z.infer<typeof mouseSkateSourceTypeSchema>;
export type MouseSkateReviewCoverage = z.infer<typeof mouseSkateReviewCoverageSchema>;
export type MouseSkateResearchConfidence = z.infer<typeof mouseSkateResearchConfidenceSchema>;
export type MouseSkateResearchCompleteness = z.infer<typeof mouseSkateResearchCompletenessSchema>;

export type MouseSkateConstruction = z.infer<typeof mouseSkateConstructionSchema>;
export type MouseSkateVariant = z.infer<typeof mouseSkateVariantSchema>;
export type MouseSkateImageCandidate = z.infer<typeof mouseSkateImageCandidateSchema>;
export type MouseSkateImages = z.infer<typeof mouseSkateImagesSchema>;
export type MouseSkateSpecs = z.infer<typeof mouseSkateSpecsSchema>;
export type MouseSkateRatings = z.infer<typeof mouseSkateRatingsSchema>;
export type MouseSkateSurfaceFitMap = z.infer<typeof mouseSkateSurfaceFitMapSchema>;
export type MouseSkateSurfacePerformanceEntry = z.infer<typeof mouseSkateSurfacePerformanceEntrySchema>;
export type MouseSkateSurfacePerformance = z.infer<typeof mouseSkateSurfacePerformanceSchema>;
export type MouseSkateRetailer = z.infer<typeof mouseSkateRetailerSchema>;
export type MouseSkateAvailability = z.infer<typeof mouseSkateAvailabilitySchema>;
export type MouseSkateSourceTestingConditions = z.infer<typeof mouseSkateSourceTestingConditionsSchema>;
export type MouseSkateSource = z.infer<typeof mouseSkateSourceSchema>;
export type MouseSkateResearch = z.infer<typeof mouseSkateResearchSchema>;
export type MouseSkateVisual = z.infer<typeof mouseSkateVisualSchema>;

export type MouseSkate = z.infer<typeof mouseSkateSchema> & {
  createdAt?: string;
  updatedAt?: string;
};
