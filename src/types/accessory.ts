import type { z } from "zod";
import type {
  mouseSkateEdgeProfileSchema,
  mouseSkateImageCandidateSchema,
  mouseSkateImageRightsSchema,
  mouseSkateImagesSchema,
  mouseSkateMaterialSchema,
  mouseSkatePerformanceEvidenceBasisSchema,
  mouseSkatePerformanceProfileSchema,
  mouseSkateResearchCompletenessSchema,
  mouseSkateResearchSchema,
  mouseSkateRetailerSchema,
  mouseSkateSchema,
  mouseSkateShapeSchema,
  mouseSkateSourceSchema,
  mouseSkateSourceTypeSchema,
  mouseSkateSurfaceFitSchema,
  mouseSkateSurfacePerformanceSchema,
  mouseSkateVariantSchema,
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
export type MouseSkateEdgeProfile = z.infer<typeof mouseSkateEdgeProfileSchema>;
export type MouseSkateImageRights = z.infer<typeof mouseSkateImageRightsSchema>;
export type MouseSkateSourceType = z.infer<typeof mouseSkateSourceTypeSchema>;
export type MouseSkateResearchCompleteness = z.infer<typeof mouseSkateResearchCompletenessSchema>;

export type MouseSkateVariant = z.infer<typeof mouseSkateVariantSchema>;
export type MouseSkateImageCandidate = z.infer<typeof mouseSkateImageCandidateSchema>;
export type MouseSkateImages = z.infer<typeof mouseSkateImagesSchema>;
export type MouseSkateSurfacePerformance = z.infer<typeof mouseSkateSurfacePerformanceSchema>;
export type MouseSkateRetailer = z.infer<typeof mouseSkateRetailerSchema>;
export type MouseSkateSource = z.infer<typeof mouseSkateSourceSchema>;
export type MouseSkateResearch = z.infer<typeof mouseSkateResearchSchema>;

export type MouseSkate = z.infer<typeof mouseSkateSchema> & {
  createdAt?: string;
  updatedAt?: string;
};
