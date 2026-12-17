export function createEmptyAccessory() {
  return {
    id: "",
    slug: "",
    brand: "",
    name: "",
    series: null,
    material: null,
    shape: null,
    variants: [],
    images: null,
    description: null,
    ratings: null,
    surfaceFit: null,
    surfacePerformance: null,
    availability: null,
    bestFor: [],
    avoidIf: [],
    notes: null,
    communitySummary: null,
    sources: [],
    research: {
      reviewCoverage: "independent-review-needed",
      confidence: "unverified",
      completeness: "stub",
    },
  };
}
