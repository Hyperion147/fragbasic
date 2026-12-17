import { imagePathSchema } from "@/lib/validation/catalog";
import type {
  MouseSkate,
  MouseSkateEdgeProfile,
  MouseSkateMaterial,
  MouseSkatePerformanceEvidenceBasis,
  MouseSkateShape,
  MouseSkateSourceType,
  MouseSkateSurfaceFit,
  MouseSkateVariant,
} from "@/types/accessory";

export const MOUSE_SKATE_ALL_FILTER = "all";
export const MOUSE_SKATE_UNKNOWN_FILTER = "unknown";
export const MOUSE_SKATE_COMPARE_LIMIT = 3;

export type MouseSkateCatalogSurface = "cloth" | "hybrid" | "glass" | "plastic";
export type MouseSkateCompatibilityType = "universal" | "mouse-specific" | "unknown";
export type MouseSkateSortKey =
  | "name-asc"
  | "name-desc"
  | "brand-asc"
  | "thickness-asc"
  | "thickness-desc";

export type MouseSkateFilterState = {
  query: string;
  brand: string;
  material: string;
  shape: string;
  surface: string;
  compatibility: string;
  sort: MouseSkateSortKey;
};

export const DEFAULT_MOUSE_SKATE_FILTERS: MouseSkateFilterState = {
  query: "",
  brand: MOUSE_SKATE_ALL_FILTER,
  material: MOUSE_SKATE_ALL_FILTER,
  shape: MOUSE_SKATE_ALL_FILTER,
  surface: MOUSE_SKATE_ALL_FILTER,
  compatibility: MOUSE_SKATE_ALL_FILTER,
  sort: "name-asc",
};

const MATERIAL_LABELS: Record<MouseSkateMaterial, string> = {
  ptfe: "PTFE",
  "hardened-ptfe": "Hardened PTFE",
  uhmwpe: "UHMWPE",
  pom: "POM",
  glass: "Glass",
  ceramic: "Ceramic",
  sapphire: "Sapphire",
  composite: "Composite",
  titanium: "Titanium",
};

const MATERIAL_ORDER: readonly MouseSkateMaterial[] = [
  "ptfe",
  "hardened-ptfe",
  "uhmwpe",
  "glass",
  "pom",
  "ceramic",
  "sapphire",
  "composite",
  "titanium",
];

const SHAPE_LABELS: Record<MouseSkateShape, string> = {
  dots: "Dots",
  donuts: "Donuts",
  pills: "Pills",
  "mouse-specific": "Mouse-specific",
};

const SHAPE_ORDER: readonly MouseSkateShape[] = [
  "dots",
  "donuts",
  "pills",
  "mouse-specific",
];

export const CATALOG_SURFACES: ReadonlyArray<{
  key: MouseSkateCatalogSurface;
  label: string;
}> = [
  { key: "cloth", label: "Cloth" },
  { key: "hybrid", label: "Hybrid" },
  { key: "glass", label: "Glass" },
  { key: "plastic", label: "Plastic" },
];

const VALID_SORT_KEYS = new Set<MouseSkateSortKey>([
  "name-asc",
  "name-desc",
  "brand-asc",
  "thickness-asc",
  "thickness-desc",
]);

const VALID_SURFACE_FILTERS = new Set<string>([
  MOUSE_SKATE_ALL_FILTER,
  "cloth",
  "hybrid",
  "glass",
  "plastic",
  MOUSE_SKATE_UNKNOWN_FILTER,
]);

const VALID_COMPATIBILITY_FILTERS = new Set<string>([
  MOUSE_SKATE_ALL_FILTER,
  "universal",
  "mouse-specific",
  MOUSE_SKATE_UNKNOWN_FILTER,
]);

const COLOR_NAME_PALETTES: Record<
  string,
  { primaryHex: string; secondaryHex: string; textHex: string; label: string }
> = {
  white: { primaryHex: "#e4e4e7", secondaryHex: "#ffffff", textHex: "#18181b", label: "White" },
  cream: { primaryHex: "#e7dcc8", secondaryHex: "#f7f1e5", textHex: "#27272a", label: "Cream" },
  "silver-grey": {
    primaryHex: "#a1a1aa",
    secondaryHex: "#e4e4e7",
    textHex: "#18181b",
    label: "Silver-grey",
  },
  grey: { primaryHex: "#71717a", secondaryHex: "#a1a1aa", textHex: "#fafafa", label: "Grey" },
  "dark grey": {
    primaryHex: "#3f3f46",
    secondaryHex: "#52525b",
    textHex: "#fafafa",
    label: "Dark grey",
  },
  black: { primaryHex: "#18181b", secondaryHex: "#3f3f46", textHex: "#fafafa", label: "Black" },
  red: { primaryHex: "#dc2626", secondaryHex: "#f87171", textHex: "#ffffff", label: "Red" },
  pink: { primaryHex: "#ec4899", secondaryHex: "#f9a8d4", textHex: "#18181b", label: "Pink" },
  purple: { primaryHex: "#7c3aed", secondaryHex: "#c4b5fd", textHex: "#ffffff", label: "Purple" },
  blue: { primaryHex: "#2563eb", secondaryHex: "#93c5fd", textHex: "#ffffff", label: "Blue" },
  orange: { primaryHex: "#ea580c", secondaryHex: "#fdba74", textHex: "#18181b", label: "Orange" },
  yellow: { primaryHex: "#ca8a04", secondaryHex: "#fde047", textHex: "#18181b", label: "Yellow" },
};

export function getMouseSkateFullName(skate: Pick<MouseSkate, "brand" | "name">) {
  return `${skate.brand} ${skate.name}`;
}

export function formatMouseSkateRating(value?: number | null) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return "—";
  }

  return value.toFixed(1);
}

export function formatMouseSkateMaterial(
  material?: MouseSkateMaterial | string | null,
) {
  if (!material) {
    return "Unknown";
  }

  return MATERIAL_LABELS[material as MouseSkateMaterial] ?? material;
}

export function formatMouseSkateShape(shape?: MouseSkateShape | string | null) {
  if (!shape) {
    return "Unknown";
  }

  return SHAPE_LABELS[shape as MouseSkateShape] ?? shape.replace(/-/g, " ");
}

export function formatMouseSkateSurface(surface: MouseSkateCatalogSurface | string) {
  const entry = CATALOG_SURFACES.find((item) => item.key === surface);
  if (entry) return entry.label;
  if (surface === MOUSE_SKATE_UNKNOWN_FILTER) return "Unverified";
  return surface.charAt(0).toUpperCase() + surface.slice(1);
}

export function getMouseSkateCompatibilityType(
  skate: Pick<MouseSkate, "shape">,
): MouseSkateCompatibilityType {
  if (!skate.shape) return "unknown";
  if (skate.shape === "mouse-specific") return "mouse-specific";
  return "universal";
}

export function formatMouseSkateCompatibility(
  type: MouseSkateCompatibilityType | string,
) {
  if (type === "universal") return "Universal";
  if (type === "mouse-specific") return "Mouse-specific";
  return "Unknown";
}

export function getMouseSkateSurfaceFitClass(
  fit?: MouseSkateSurfaceFit | null,
) {
  if (!fit || fit === "unknown") {
    return "border-border bg-muted/40 text-muted-foreground";
  }

  if (fit === "excellent") {
    return "border-[var(--fit-excellent-border)] bg-[var(--fit-excellent-bg)] text-[var(--fit-excellent-fg)]";
  }

  if (fit === "good") {
    return "border-[var(--fit-good-border)] bg-[var(--fit-good-bg)] text-[var(--fit-good-fg)]";
  }

  if (fit === "usable") {
    return "border-[var(--fit-usable-border)] bg-[var(--fit-usable-bg)] text-[var(--fit-usable-fg)]";
  }

  return "border-[var(--fit-avoid-border)] bg-[var(--fit-avoid-bg)] text-[var(--fit-avoid-fg)]";
}

export function getMouseSkateVisual(skate: Pick<MouseSkate, "visual">) {
  return {
    colorName: skate.visual?.colorName ?? "Skate color",
    primaryHex: skate.visual?.primaryHex ?? "#8b5cf6",
    secondaryHex: skate.visual?.secondaryHex ?? "#c4b5fd",
    textHex: skate.visual?.textHex ?? "#0f172a",
  };
}

export function getMouseSkateIllustrationVisual(
  skate: Pick<MouseSkate, "visual" | "colors" | "variants">,
  preferredColor?: string | null,
): {
  colorName: string;
  primaryHex: string;
  secondaryHex: string;
  textHex: string;
  hasVerifiedColor: boolean;
} {
  if (preferredColor) {
    const normalized = preferredColor.trim().toLowerCase();
    const matched = COLOR_NAME_PALETTES[normalized];
    if (matched) {
      return {
        colorName: matched.label,
        primaryHex: matched.primaryHex,
        secondaryHex: matched.secondaryHex,
        textHex: matched.textHex,
        hasVerifiedColor: true,
      };
    }
  }

  if (skate.visual) {
    return {
      colorName: skate.visual.colorName,
      primaryHex: skate.visual.primaryHex,
      secondaryHex: skate.visual.secondaryHex ?? skate.visual.primaryHex,
      textHex: skate.visual.textHex ?? "#0f172a",
      hasVerifiedColor: true,
    };
  }

  const candidateColor =
    skate.colors?.[0] ??
    skate.variants?.find((variant) => Boolean(variant.color))?.color ??
    null;

  if (candidateColor) {
    const normalized = candidateColor.trim().toLowerCase();
    const matched = COLOR_NAME_PALETTES[normalized];
    if (matched) {
      return {
        colorName: matched.label,
        primaryHex: matched.primaryHex,
        secondaryHex: matched.secondaryHex,
        textHex: matched.textHex,
        hasVerifiedColor: true,
      };
    }
  }

  return {
    colorName: "Neutral schematic",
    primaryHex: "#71717a",
    secondaryHex: "#a1a1aa",
    textHex: "#fafafa",
    hasVerifiedColor: false,
  };
}

export function getApprovedMouseSkateImage(
  skate: Pick<MouseSkate, "brand" | "name" | "images"> | undefined | null,
): { src: string; alt: string; attribution?: string } | null {
  const main = skate?.images?.main;
  if (!main) return null;

  const rights = skate?.images?.rights;
  if (rights === "unverified" || rights === "restricted") {
    return null;
  }

  if (!imagePathSchema.safeParse(main).success) {
    return null;
  }

  return {
    src: main,
    alt: skate?.images?.alt ?? `${skate.brand} ${skate.name} mouse skates`,
    attribution: skate?.images?.attribution ?? undefined,
  };
}

export function getMouseSkateSpeedScore(
  skate: Pick<MouseSkate, "ratings">,
): number | null {
  const speed = skate.ratings?.speed;
  return typeof speed === "number" && Number.isFinite(speed) ? speed : null;
}

export function compareMouseSkatesBySpeed(
  left: Pick<MouseSkate, "brand" | "name" | "ratings">,
  right: Pick<MouseSkate, "brand" | "name" | "ratings">,
  order: "fastest" | "slowest" = "fastest",
) {
  const leftSpeed = getMouseSkateSpeedScore(left);
  const rightSpeed = getMouseSkateSpeedScore(right);

  if (leftSpeed !== null && rightSpeed !== null && leftSpeed !== rightSpeed) {
    return order === "fastest" ? rightSpeed - leftSpeed : leftSpeed - rightSpeed;
  }

  if (leftSpeed !== null && rightSpeed === null) return -1;
  if (leftSpeed === null && rightSpeed !== null) return 1;

  return getMouseSkateFullName(left).localeCompare(getMouseSkateFullName(right));
}

export function getMouseSkateEffectiveSurfaceFit(
  skate: Pick<MouseSkate, "surfaceFit" | "surfacePerformance" | "specs">,
  surface: MouseSkateCatalogSurface,
): MouseSkateSurfaceFit | null {
  const perfFit =
    surface === "cloth" || surface === "hybrid" || surface === "glass"
      ? skate.surfacePerformance?.[surface]?.fit
      : undefined;

  if (perfFit && perfFit !== "unknown") {
    return perfFit;
  }

  const directFit = skate.surfaceFit?.[surface];
  if (directFit && directFit !== "unknown") {
    return directFit;
  }

  if (skate.specs?.discouragedSurfaces?.includes(surface)) {
    return "avoid";
  }

  if (skate.specs?.recommendedSurfaces?.includes(surface)) {
    return "good";
  }

  return null;
}

export function getMouseSkateSupportedSurfaces(
  skate: Pick<MouseSkate, "surfaceFit" | "surfacePerformance" | "specs">,
): Array<{
  surface: MouseSkateCatalogSurface;
  label: string;
  fit: "excellent" | "good";
}> {
  const supported: Array<{
    surface: MouseSkateCatalogSurface;
    label: string;
    fit: "excellent" | "good";
  }> = [];

  for (const { key, label } of CATALOG_SURFACES) {
    const fit = getMouseSkateEffectiveSurfaceFit(skate, key);
    if (fit === "excellent" || fit === "good") {
      supported.push({ surface: key, label, fit });
    }
  }

  return supported;
}

export function hasAnyVerifiedSurfaceData(
  skate: Pick<MouseSkate, "surfaceFit" | "surfacePerformance" | "specs">,
): boolean {
  return CATALOG_SURFACES.some(
    ({ key }) => getMouseSkateEffectiveSurfaceFit(skate, key) !== null,
  );
}

export function getMouseSkateThicknessValues(
  skate: Pick<MouseSkate, "thicknessMm" | "variants">,
): number[] {
  const variantValues = Array.from(
    new Set(
      (skate.variants ?? [])
        .map((variant) => variant.thicknessMm)
        .filter((value): value is number => typeof value === "number" && Number.isFinite(value)),
    ),
  ).sort((a, b) => a - b);

  if (variantValues.length > 0) {
    return variantValues;
  }

  if (typeof skate.thicknessMm === "number" && Number.isFinite(skate.thicknessMm)) {
    return [skate.thicknessMm];
  }

  return [];
}

export function getMouseSkateThicknessLabel(
  skate: Pick<MouseSkate, "thicknessMm" | "variants">,
) {
  const values = getMouseSkateThicknessValues(skate);
  if (values.length > 0) {
    return `${values.join(" / ")} mm`;
  }

  return "Not listed";
}

export function getMouseSkateDiameterLabel(
  skate: Pick<MouseSkate, "diameterMm" | "variants">,
) {
  const variantValues = Array.from(
    new Set(
      (skate.variants ?? [])
        .map((variant) => variant.diameterMm)
        .filter((value): value is number => typeof value === "number" && Number.isFinite(value)),
    ),
  ).sort((a, b) => a - b);

  if (variantValues.length > 0) {
    return `${variantValues.join(" / ")} mm`;
  }

  if (typeof skate.diameterMm === "number" && Number.isFinite(skate.diameterMm)) {
    return `${skate.diameterMm} mm`;
  }

  return "Not listed";
}

export function getMouseSkateQuantityLabel(
  skate: Pick<MouseSkate, "quantity" | "variants">,
) {
  const variantValues = Array.from(
    new Set(
      (skate.variants ?? [])
        .map((variant) => variant.quantity)
        .filter((value): value is number => typeof value === "number" && Number.isFinite(value)),
    ),
  ).sort((a, b) => a - b);

  if (variantValues.length > 0) {
    return `${variantValues.join(" / ")} pcs`;
  }

  if (skate.quantity) {
    return skate.quantity;
  }

  return "Not listed";
}

export function getMouseSkateDimensionsSummary(
  skate: Pick<MouseSkate, "shape" | "thicknessMm" | "diameterMm" | "quantity" | "variants">,
): {
  footprint: string | null;
  thickness: string | null;
  minThicknessMm: number | null;
  maxThicknessMm: number | null;
  quantity: string | null;
  compact: string | null;
} {
  const thicknessValues = getMouseSkateThicknessValues(skate);
  const thickness = thicknessValues.length > 0 ? `${thicknessValues.join("/")} mm` : null;

  const diameterValues = Array.from(
    new Set(
      (skate.variants ?? [])
        .map((variant) => variant.diameterMm)
        .filter((value): value is number => typeof value === "number" && Number.isFinite(value)),
    ),
  ).sort((a, b) => a - b);

  let footprint: string | null = null;
  if (diameterValues.length > 0) {
    footprint = `Ø ${diameterValues.join("/")} mm`;
  } else if (typeof skate.diameterMm === "number" && Number.isFinite(skate.diameterMm)) {
    footprint = `Ø ${skate.diameterMm} mm`;
  } else {
    const pillPairs = Array.from(
      new Set(
        (skate.variants ?? [])
          .filter(
            (variant): variant is typeof variant & { lengthMm: number; widthMm: number } =>
              typeof variant.lengthMm === "number" &&
              Number.isFinite(variant.lengthMm) &&
              typeof variant.widthMm === "number" &&
              Number.isFinite(variant.widthMm),
          )
          .map((variant) => `${variant.lengthMm}×${variant.widthMm}`),
      ),
    );

    if (pillPairs.length > 0) {
      footprint = `${pillPairs.join(" / ")} mm`;
    }
  }

  const quantityRaw = getMouseSkateQuantityLabel(skate);
  const quantity = quantityRaw === "Not listed" ? null : quantityRaw;

  const compactParts = [footprint, thickness].filter((part): part is string => Boolean(part));

  return {
    footprint,
    thickness,
    minThicknessMm: thicknessValues[0] ?? null,
    maxThicknessMm: thicknessValues[thicknessValues.length - 1] ?? null,
    quantity,
    compact: compactParts.length > 0 ? compactParts.join(" · ") : null,
  };
}

export function getMouseSkateFacetOptions(skates: readonly MouseSkate[]) {
  const brandCounts = new Map<string, number>();
  const materialCounts = new Map<string, number>();
  const shapeCounts = new Map<string, number>();
  const surfaceCounts = new Map<string, number>();
  const compatibilityCounts = new Map<MouseSkateCompatibilityType, number>();

  for (const skate of skates) {
    brandCounts.set(skate.brand, (brandCounts.get(skate.brand) ?? 0) + 1);

    const materialKey = skate.material ?? MOUSE_SKATE_UNKNOWN_FILTER;
    materialCounts.set(materialKey, (materialCounts.get(materialKey) ?? 0) + 1);

    const shapeKey = skate.shape ?? MOUSE_SKATE_UNKNOWN_FILTER;
    shapeCounts.set(shapeKey, (shapeCounts.get(shapeKey) ?? 0) + 1);

    const compat = getMouseSkateCompatibilityType(skate);
    compatibilityCounts.set(compat, (compatibilityCounts.get(compat) ?? 0) + 1);

    let hasSurface = false;
    for (const { key } of CATALOG_SURFACES) {
      const fit = getMouseSkateEffectiveSurfaceFit(skate, key);
      if (fit !== null) hasSurface = true;
      if (fit === "excellent" || fit === "good") {
        surfaceCounts.set(key, (surfaceCounts.get(key) ?? 0) + 1);
      }
    }
    if (!hasSurface) {
      surfaceCounts.set(
        MOUSE_SKATE_UNKNOWN_FILTER,
        (surfaceCounts.get(MOUSE_SKATE_UNKNOWN_FILTER) ?? 0) + 1,
      );
    }
  }

  const brands = Array.from(brandCounts.entries())
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([value, count]) => ({ value, label: value, count }));

  const materials = [
    ...MATERIAL_ORDER.filter((key) => materialCounts.has(key)).map((value) => ({
      value,
      label: formatMouseSkateMaterial(value),
      count: materialCounts.get(value) ?? 0,
    })),
    ...(materialCounts.has(MOUSE_SKATE_UNKNOWN_FILTER)
      ? [
          {
            value: MOUSE_SKATE_UNKNOWN_FILTER,
            label: "Unknown",
            count: materialCounts.get(MOUSE_SKATE_UNKNOWN_FILTER) ?? 0,
          },
        ]
      : []),
  ];

  const shapes = [
    ...SHAPE_ORDER.filter((key) => shapeCounts.has(key)).map((value) => ({
      value,
      label: formatMouseSkateShape(value),
      count: shapeCounts.get(value) ?? 0,
    })),
    ...(shapeCounts.has(MOUSE_SKATE_UNKNOWN_FILTER)
      ? [
          {
            value: MOUSE_SKATE_UNKNOWN_FILTER,
            label: "Unknown",
            count: shapeCounts.get(MOUSE_SKATE_UNKNOWN_FILTER) ?? 0,
          },
        ]
      : []),
  ];

  const surfaces = [
    ...CATALOG_SURFACES.filter(({ key }) => (surfaceCounts.get(key) ?? 0) > 0).map(
      ({ key, label }) => ({
        value: key,
        label,
        count: surfaceCounts.get(key) ?? 0,
      }),
    ),
    ...(surfaceCounts.has(MOUSE_SKATE_UNKNOWN_FILTER)
      ? [
          {
            value: MOUSE_SKATE_UNKNOWN_FILTER,
            label: "Unverified",
            count: surfaceCounts.get(MOUSE_SKATE_UNKNOWN_FILTER) ?? 0,
          },
        ]
      : []),
  ];

  const compatibilities: Array<{ value: MouseSkateCompatibilityType; label: string; count: number }> = [
    ...(["universal", "mouse-specific", "unknown"] as const)
      .filter((key) => (compatibilityCounts.get(key) ?? 0) > 0)
      .map((value) => ({
        value,
        label: formatMouseSkateCompatibility(value),
        count: compatibilityCounts.get(value) ?? 0,
      })),
  ];

  return { brands, materials, shapes, surfaces, compatibilities };
}

function normalizeQueryText(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function filterAndSortMouseSkates(
  skates: readonly MouseSkate[],
  filters: MouseSkateFilterState,
): MouseSkate[] {
  const normalizedQuery = normalizeQueryText(filters.query);

  const matched = skates.filter((skate) => {
    if (filters.brand !== MOUSE_SKATE_ALL_FILTER && skate.brand !== filters.brand) {
      return false;
    }

    if (filters.material !== MOUSE_SKATE_ALL_FILTER) {
      if (filters.material === MOUSE_SKATE_UNKNOWN_FILTER) {
        if (skate.material != null) return false;
      } else if (skate.material !== filters.material) {
        return false;
      }
    }

    if (filters.shape !== MOUSE_SKATE_ALL_FILTER) {
      if (filters.shape === MOUSE_SKATE_UNKNOWN_FILTER) {
        if (skate.shape != null) return false;
      } else if (skate.shape !== filters.shape) {
        return false;
      }
    }

    if (filters.compatibility !== MOUSE_SKATE_ALL_FILTER) {
      if (getMouseSkateCompatibilityType(skate) !== filters.compatibility) {
        return false;
      }
    }

    if (filters.surface !== MOUSE_SKATE_ALL_FILTER) {
      if (filters.surface === MOUSE_SKATE_UNKNOWN_FILTER) {
        if (hasAnyVerifiedSurfaceData(skate)) return false;
      } else {
        const fit = getMouseSkateEffectiveSurfaceFit(
          skate,
          filters.surface as MouseSkateCatalogSurface,
        );
        if (fit !== "excellent" && fit !== "good") {
          return false;
        }
      }
    }

    if (!normalizedQuery) {
      return true;
    }

    const haystack = normalizeQueryText(
      [
        getMouseSkateFullName(skate),
        skate.series ?? "",
        ...(skate.aliases ?? []),
        skate.material ?? "",
        skate.material ? formatMouseSkateMaterial(skate.material) : "",
        skate.materialDetail ?? "",
        skate.shape ?? "",
        skate.shape ? formatMouseSkateShape(skate.shape) : "",
        ...(skate.colors ?? []),
        ...(skate.variants ?? []).flatMap((variant) => [
          variant.label ?? "",
          variant.color ?? "",
          variant.thicknessMm ? `${variant.thicknessMm}mm` : "",
          variant.diameterMm ? `${variant.diameterMm}mm` : "",
        ]),
        skate.description ?? "",
        skate.notes ?? "",
      ].join(" "),
    );

    const tokens = normalizedQuery.split(/\s+/).filter(Boolean);
    return tokens.every((token) => haystack.includes(token));
  });

  return [...matched].sort((left, right) => {
    const leftFull = getMouseSkateFullName(left);
    const rightFull = getMouseSkateFullName(right);

    if (filters.sort === "name-desc") {
      return rightFull.localeCompare(leftFull);
    }

    if (filters.sort === "brand-asc") {
      return (
        left.brand.localeCompare(right.brand) ||
        left.name.localeCompare(right.name)
      );
    }

    if (filters.sort === "thickness-asc" || filters.sort === "thickness-desc") {
      const leftSummary = getMouseSkateDimensionsSummary(left);
      const rightSummary = getMouseSkateDimensionsSummary(right);
      const leftVal =
        filters.sort === "thickness-asc"
          ? leftSummary.minThicknessMm
          : leftSummary.maxThicknessMm;
      const rightVal =
        filters.sort === "thickness-asc"
          ? rightSummary.minThicknessMm
          : rightSummary.maxThicknessMm;

      if (leftVal !== null && rightVal !== null && leftVal !== rightVal) {
        return filters.sort === "thickness-asc"
          ? leftVal - rightVal
          : rightVal - leftVal;
      }
      if (leftVal !== null && rightVal === null) return -1;
      if (leftVal === null && rightVal !== null) return 1;
    }

    return leftFull.localeCompare(rightFull);
  });
}

export function parseMouseSkateFiltersFromParams(
  params: URLSearchParams,
): MouseSkateFilterState {
  const rawSort = params.get("sort");
  const rawSurface = params.get("surface");
  const rawCompat = params.get("fit");

  return {
    query: params.get("q") ?? "",
    brand: params.get("brand")?.trim() || MOUSE_SKATE_ALL_FILTER,
    material: params.get("material")?.trim() || MOUSE_SKATE_ALL_FILTER,
    shape: params.get("shape")?.trim() || MOUSE_SKATE_ALL_FILTER,
    surface:
      rawSurface && VALID_SURFACE_FILTERS.has(rawSurface)
        ? rawSurface
        : MOUSE_SKATE_ALL_FILTER,
    compatibility:
      rawCompat && VALID_COMPATIBILITY_FILTERS.has(rawCompat)
        ? rawCompat
        : MOUSE_SKATE_ALL_FILTER,
    sort:
      rawSort && VALID_SORT_KEYS.has(rawSort as MouseSkateSortKey)
        ? (rawSort as MouseSkateSortKey)
        : DEFAULT_MOUSE_SKATE_FILTERS.sort,
  };
}

export function serializeMouseSkateFiltersToParams(
  filters: MouseSkateFilterState,
): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.query.trim()) params.set("q", filters.query.trim());
  if (filters.brand !== MOUSE_SKATE_ALL_FILTER) params.set("brand", filters.brand);
  if (filters.material !== MOUSE_SKATE_ALL_FILTER) params.set("material", filters.material);
  if (filters.shape !== MOUSE_SKATE_ALL_FILTER) params.set("shape", filters.shape);
  if (filters.surface !== MOUSE_SKATE_ALL_FILTER) params.set("surface", filters.surface);
  if (filters.compatibility !== MOUSE_SKATE_ALL_FILTER) {
    params.set("fit", filters.compatibility);
  }
  if (filters.sort !== DEFAULT_MOUSE_SKATE_FILTERS.sort) {
    params.set("sort", filters.sort);
  }
  return params;
}

const EDGE_PROFILE_LABELS: Record<MouseSkateEdgeProfile, string> = {
  rounded: "Rounded edges",
  curved: "Curved edges",
  flat: "Flat edges",
  beveled: "Beveled edges",
  unknown: "Unverified",
};

export function formatMouseSkateEdgeProfile(
  profile?: MouseSkateEdgeProfile | null,
): string | null {
  if (!profile || profile === "unknown") return null;
  return EDGE_PROFILE_LABELS[profile] ?? null;
}

const SOURCE_TYPE_META: Record<
  MouseSkateSourceType,
  { label: string; group: "manufacturer" | "review" | "community" }
> = {
  official: { label: "Official", group: "manufacturer" },
  store: { label: "Retailer", group: "manufacturer" },
  review: { label: "Independent review", group: "review" },
  reddit: { label: "Community", group: "community" },
  personal: { label: "Editorial note", group: "review" },
};

export function formatMouseSkateSourceType(type: MouseSkateSourceType): string {
  return SOURCE_TYPE_META[type]?.label ?? type;
}

export function getMouseSkateSourceGroup(
  type: MouseSkateSourceType,
): "manufacturer" | "review" | "community" {
  return SOURCE_TYPE_META[type]?.group ?? "manufacturer";
}

export function formatMouseSkateColorName(color?: string | null): string | null {
  if (!color?.trim()) return null;
  const trimmed = color.trim();
  const matched = COLOR_NAME_PALETTES[trimmed.toLowerCase()];
  if (matched) return matched.label;
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

export function formatMouseSkateVariantDimensions(
  variant: MouseSkateVariant,
): string | null {
  if (
    typeof variant.diameterMm === "number" &&
    Number.isFinite(variant.diameterMm)
  ) {
    if (
      typeof variant.innerDiameterMm === "number" &&
      Number.isFinite(variant.innerDiameterMm)
    ) {
      return `Ø ${variant.diameterMm} mm (inner ${variant.innerDiameterMm} mm)`;
    }
    return `Ø ${variant.diameterMm} mm`;
  }

  if (
    typeof variant.lengthMm === "number" &&
    Number.isFinite(variant.lengthMm) &&
    typeof variant.widthMm === "number" &&
    Number.isFinite(variant.widthMm)
  ) {
    return `${variant.widthMm} × ${variant.lengthMm} mm`;
  }

  return null;
}

export function formatMouseSkateVariantThickness(
  variant: MouseSkateVariant,
): string | null {
  if (
    typeof variant.thicknessMm !== "number" ||
    !Number.isFinite(variant.thicknessMm)
  ) {
    return null;
  }

  if (
    typeof variant.thicknessToleranceMm === "number" &&
    Number.isFinite(variant.thicknessToleranceMm) &&
    variant.thicknessToleranceMm > 0
  ) {
    return `${variant.thicknessMm} ± ${variant.thicknessToleranceMm} mm`;
  }

  return `${variant.thicknessMm} mm`;
}

export function formatMouseSkateVariantLabel(
  variant: MouseSkateVariant,
  index: number,
): string {
  if (variant.label?.trim()) {
    return variant.label.trim();
  }

  const parts: string[] = [];
  const dims = formatMouseSkateVariantDimensions(variant);
  if (dims) parts.push(dims);
  const color = formatMouseSkateColorName(variant.color);
  if (color) parts.push(color);
  if (typeof variant.quantity === "number" && Number.isFinite(variant.quantity)) {
    parts.push(`${variant.quantity} pcs`);
  }

  return parts.length > 0 ? parts.join(" · ") : `Variant ${index + 1}`;
}

export type ResolvedMouseSkateVariantSpecs = {
  variantIndex: number | null;
  variantLabel: string | null;
  dimensions: string | null;
  thickness: string | null;
  quantity: string | null;
  quantityNote: string | null;
  color: string | null;
  rawColor: string | null;
  sku: string | null;
  compatibleMice: string[];
  notes: string | null;
};

/**
 * Resolves specifications for a specific variant without mixing measurements,
 * pack counts, or colorways from unrelated variants.
 */
export function resolveMouseSkateVariantSpecs(
  skate: Pick<
    MouseSkate,
    "shape" | "diameterMm" | "thicknessMm" | "quantity" | "colors" | "variants"
  >,
  variantIndex = 0,
): ResolvedMouseSkateVariantSpecs {
  const variants = skate.variants ?? [];
  if (variants.length > 0) {
    const safeIndex =
      variantIndex >= 0 && variantIndex < variants.length ? variantIndex : 0;
    const active = variants[safeIndex];
    const dimensions = formatMouseSkateVariantDimensions(active);
    const thickness = formatMouseSkateVariantThickness(active);
    const quantity =
      typeof active.quantity === "number" && Number.isFinite(active.quantity)
        ? `${active.quantity} pcs`
        : null;

    return {
      variantIndex: safeIndex,
      variantLabel: formatMouseSkateVariantLabel(active, safeIndex),
      dimensions:
        dimensions ??
        (skate.shape === "mouse-specific" ? "Per-mouse cut" : null),
      thickness,
      quantity,
      quantityNote: active.quantityNote ?? null,
      color: formatMouseSkateColorName(active.color),
      rawColor: active.color ?? null,
      sku: active.sku ?? null,
      compatibleMice: active.compatibleMice ?? [],
      notes: active.notes ?? null,
    };
  }

  const topColor = skate.colors?.length
    ? skate.colors
        .map((c) => formatMouseSkateColorName(c))
        .filter((c): c is string => Boolean(c))
        .join(", ")
    : null;

  return {
    variantIndex: null,
    variantLabel: null,
    dimensions:
      typeof skate.diameterMm === "number" && Number.isFinite(skate.diameterMm)
        ? `Ø ${skate.diameterMm} mm`
        : skate.shape === "mouse-specific"
          ? "Per-mouse cut"
          : null,
    thickness:
      typeof skate.thicknessMm === "number" && Number.isFinite(skate.thicknessMm)
        ? `${skate.thicknessMm} mm`
        : null,
    quantity: skate.quantity ?? null,
    quantityNote: null,
    color: topColor,
    rawColor: skate.colors?.[0] ?? null,
    sku: null,
    compatibleMice: [],
    notes: null,
  };
}

export type MouseSkateEvidenceSummary = {
  basis: MouseSkatePerformanceEvidenceBasis | "unverified";
  badgeLabel: string;
  disclosure: string;
  needsIndependentReview: boolean;
  counts: {
    official: number;
    store: number;
    review: number;
    reddit: number;
    personal: number;
    total: number;
  };
};

export function getMouseSkateEvidenceSummary(
  skate: Pick<MouseSkate, "performanceProfile" | "research" | "sources" | "communitySummary">,
): MouseSkateEvidenceSummary {
  const counts = {
    official: 0,
    store: 0,
    review: 0,
    reddit: 0,
    personal: 0,
    total: (skate.sources ?? []).length,
  };

  for (const source of skate.sources ?? []) {
    counts[source.type] += 1;
  }

  const rawBasis = skate.performanceProfile?.evidenceBasis ?? null;
  const reviewCoverage = skate.research?.reviewCoverage ?? null;
  const hasIndependentOrCommunity =
    counts.review > 0 || counts.reddit > 0 || Boolean(skate.communitySummary?.trim());
  const needsIndependentReview =
    reviewCoverage === "independent-review-needed" ||
    rawBasis === "manufacturer-claimed" ||
    (!hasIndependentOrCommunity && rawBasis !== "measured" && rawBasis !== "reviewer-consensus");

  if (rawBasis === "mixed") {
    return {
      basis: "mixed",
      badgeLabel: "Specs + community synthesis",
      disclosure:
        "Synthesized from manufacturer or retailer specs alongside independent reviews and community reports. FragBasic has not physically tested this skate.",
      needsIndependentReview: false,
      counts,
    };
  }

  if (rawBasis === "reviewer-consensus") {
    return {
      basis: "reviewer-consensus",
      badgeLabel: "Independent reviews",
      disclosure:
        "Synthesized from independent reviewer observations and published specifications. FragBasic has not physically tested this skate.",
      needsIndependentReview: false,
      counts,
    };
  }

  if (rawBasis === "measured") {
    return {
      basis: "measured",
      badgeLabel: "Published measurements",
      disclosure:
        "Includes published external test measurements alongside specifications. FragBasic has not physically tested this skate.",
      needsIndependentReview: false,
      counts,
    };
  }

  if (rawBasis === "community-impressions") {
    return {
      basis: "community-impressions",
      badgeLabel: "Community reports",
      disclosure:
        "Based primarily on community experiences; official specifications or formal independent reviews remain incomplete. FragBasic has not physically tested this skate.",
      needsIndependentReview: counts.review === 0,
      counts,
    };
  }

  if (rawBasis === "manufacturer-claimed") {
    return {
      basis: "manufacturer-claimed",
      badgeLabel: "Manufacturer specs only",
      disclosure:
        "Current glide and suitability notes come from manufacturer or retailer listings. Independent reviews and long-term community testing are still needed.",
      needsIndependentReview: true,
      counts,
    };
  }

  if (counts.total > 0 || skate.communitySummary?.trim()) {
    return {
      basis: "insufficient",
      badgeLabel: needsIndependentReview
        ? "Limited evidence"
        : "Source-backed notes",
      disclosure:
        "Qualitative performance characteristics are not yet fully verified from published sources. FragBasic has not physically tested this skate.",
      needsIndependentReview,
      counts,
    };
  }

  return {
    basis: "unverified",
    badgeLabel: "Evidence pending",
    disclosure:
      "Performance characteristics and independent observations have not yet been verified for this skate. FragBasic has not physically tested this skate.",
    needsIndependentReview: true,
    counts,
  };
}

export type MouseSkateCompareParseResult = {
  slugs: string[];
  invalidSlugs: string[];
  hasExplicitParam: boolean;
};

/**
 * Parses comparison slugs from `?skates=a,b,c` or `?left=a`, preserving order,
 * removing duplicates, capping to 3, and surfacing invalid/unpublished slugs.
 */
export function parseMouseSkateCompareParams(
  params: URLSearchParams,
  validSlugs: ReadonlySet<string>,
): MouseSkateCompareParseResult {
  const hasSkates = params.has("skates");
  const hasLeft = params.has("left");
  const hasExplicitParam = hasSkates || hasLeft;

  const rawTokens: string[] = [];
  if (hasSkates) {
    const raw = params.get("skates") ?? "";
    for (const part of raw.split(",")) {
      const trimmed = part.trim();
      if (trimmed) rawTokens.push(trimmed);
    }
  } else if (hasLeft) {
    const left = (params.get("left") ?? "").trim();
    if (left) rawTokens.push(left);
  }

  const slugs: string[] = [];
  const invalidSlugs: string[] = [];
  const seen = new Set<string>();

  for (const token of rawTokens) {
    if (seen.has(token)) continue;
    seen.add(token);
    if (validSlugs.has(token)) {
      if (slugs.length < MOUSE_SKATE_COMPARE_LIMIT) {
        slugs.push(token);
      }
    } else {
      invalidSlugs.push(token);
    }
  }

  return { slugs, invalidSlugs, hasExplicitParam };
}

export function buildMouseSkateCompareHref(slugs: readonly string[]): string {
  const unique = Array.from(
    new Set(slugs.map((slug) => slug.trim()).filter(Boolean)),
  ).slice(0, MOUSE_SKATE_COMPARE_LIMIT);

  if (unique.length === 0) {
    return "/accessories/mouse-skates/compare";
  }

  if (unique.length === 1) {
    return `/accessories/mouse-skates/compare?left=${encodeURIComponent(unique[0])}`;
  }

  return `/accessories/mouse-skates/compare?skates=${unique
    .map((slug) => encodeURIComponent(slug))
    .join(",")}`;
}

export function buildMouseSkateCatalogHref(slugs: readonly string[]): string {
  const unique = Array.from(
    new Set(slugs.map((slug) => slug.trim()).filter(Boolean)),
  ).slice(0, MOUSE_SKATE_COMPARE_LIMIT);

  if (unique.length === 0) {
    return "/accessories/mouse-skates";
  }

  return `/accessories/mouse-skates?compare=${unique
    .map((slug) => encodeURIComponent(slug))
    .join(",")}`;
}

export type RelatedMouseSkate = {
  skate: MouseSkate;
  reason: string;
  relationship: "family-form-factor" | "family" | "material-surface" | "material" | "surface";
};

function isSameFamily(left: MouseSkate, right: MouseSkate): boolean {
  if (left.familySlug && right.familySlug && left.familySlug === right.familySlug) {
    return true;
  }
  if (
    left.brand.toLowerCase() === right.brand.toLowerCase() &&
    left.series &&
    right.series &&
    left.series.toLowerCase() === right.series.toLowerCase()
  ) {
    return true;
  }
  return false;
}

/**
 * Selects related skates purely from verified, explainable attributes
 * (same product family, alternative form factor, same contact material,
 * or shared verified surface compatibility) without fabricated similarity scores.
 */
export function getRelatedMouseSkates(
  skate: MouseSkate,
  allSkates: readonly MouseSkate[],
  limit = 4,
): RelatedMouseSkate[] {
  const candidates = allSkates.filter((entry) => entry.slug !== skate.slug);
  const skateSurfaces = new Set(
    getMouseSkateSupportedSurfaces(skate).map((item) => item.surface),
  );

  type BucketedCandidate = RelatedMouseSkate & { priority: number; tieBreaker: string };
  const ranked: BucketedCandidate[] = [];

  for (const candidate of candidates) {
    const sameFamily = isSameFamily(skate, candidate);
    const sameMaterial = Boolean(skate.material && candidate.material === skate.material);
    const sameShape = Boolean(skate.shape && candidate.shape === skate.shape);
    const candidateSurfaces = getMouseSkateSupportedSurfaces(candidate);
    const sharedSurfaces = candidateSurfaces.filter((item) =>
      skateSurfaces.has(item.surface),
    );
    const sharedSurfaceLabels = sharedSurfaces.map((item) => item.label);
    const familyLabel = skate.series?.trim() || skate.brand;

    if (sameFamily && !sameShape && candidate.shape) {
      ranked.push({
        skate: candidate,
        relationship: "family-form-factor",
        reason: `Same ${familyLabel} family · ${formatMouseSkateShape(candidate.shape)} form factor`,
        priority: 1,
        tieBreaker: getMouseSkateFullName(candidate),
      });
      continue;
    }

    if (sameFamily) {
      ranked.push({
        skate: candidate,
        relationship: "family",
        reason: `Same ${familyLabel} family`,
        priority: 2,
        tieBreaker: getMouseSkateFullName(candidate),
      });
      continue;
    }

    if (sameMaterial && sharedSurfaceLabels.length > 0) {
      const surfaceText = sharedSurfaceLabels.slice(0, 2).join(" & ");
      ranked.push({
        skate: candidate,
        relationship: "material-surface",
        reason: `Same ${formatMouseSkateMaterial(skate.material)} · ${surfaceText} compatible`,
        priority: sameShape ? 3 : 4,
        tieBreaker: getMouseSkateFullName(candidate),
      });
      continue;
    }

    if (sameMaterial) {
      ranked.push({
        skate: candidate,
        relationship: "material",
        reason: `Same ${formatMouseSkateMaterial(skate.material)} material`,
        priority: 5,
        tieBreaker: getMouseSkateFullName(candidate),
      });
      continue;
    }

    if (sharedSurfaceLabels.length > 0) {
      const surfaceText = sharedSurfaceLabels.slice(0, 2).join(" & ");
      ranked.push({
        skate: candidate,
        relationship: "surface",
        reason:
          sameShape && candidate.shape
            ? `${formatMouseSkateShape(candidate.shape)} · ${surfaceText} compatible`
            : `${surfaceText} pad compatible`,
        priority: sameShape ? 6 : 7,
        tieBreaker: getMouseSkateFullName(candidate),
      });
    }
  }

  ranked.sort(
    (left, right) =>
      left.priority - right.priority || left.tieBreaker.localeCompare(right.tieBreaker),
  );

  return ranked.slice(0, limit).map(({ skate: entry, reason, relationship }) => ({
    skate: entry,
    reason,
    relationship,
  }));
}

export type MouseSkateDifferenceHighlight = {
  key: string;
  label: string;
  summary: string;
  differs: boolean;
};

/**
 * Summarizes top-level factual differences across 2-3 selected skates without
 * ranking or declaring a winner.
 */
export function summarizeMouseSkateDifferences(
  skates: readonly MouseSkate[],
): MouseSkateDifferenceHighlight[] {
  if (skates.length < 2) return [];

  const highlights: MouseSkateDifferenceHighlight[] = [];

  const materials = skates.map((s) => formatMouseSkateMaterial(s.material));
  const uniqueMaterials = Array.from(new Set(materials));
  highlights.push({
    key: "material",
    label: "Material",
    summary:
      uniqueMaterials.length > 1
        ? uniqueMaterials.join(" vs ")
        : `All ${uniqueMaterials[0]}`,
    differs: uniqueMaterials.length > 1,
  });

  const shapes = skates.map((s) => formatMouseSkateShape(s.shape));
  const uniqueShapes = Array.from(new Set(shapes));
  highlights.push({
    key: "shape",
    label: "Form factor",
    summary:
      uniqueShapes.length > 1 ? uniqueShapes.join(" vs ") : `All ${uniqueShapes[0]}`,
    differs: uniqueShapes.length > 1,
  });

  const thicknesses = skates.map((s) => getMouseSkateDimensionsSummary(s).thickness ?? "Not listed");
  const uniqueThicknesses = Array.from(new Set(thicknesses));
  highlights.push({
    key: "thickness",
    label: "Thickness",
    summary:
      uniqueThicknesses.length > 1
        ? uniqueThicknesses.join(" vs ")
        : uniqueThicknesses[0] === "Not listed"
          ? "Thickness unverified"
          : `All ${uniqueThicknesses[0]}`,
    differs: uniqueThicknesses.length > 1,
  });

  const glassFits = skates.map(
    (s) => getMouseSkateEffectiveSurfaceFit(s, "glass") ?? "unverified",
  );
  const uniqueGlassFits = Array.from(new Set(glassFits));
  highlights.push({
    key: "glass-fit",
    label: "Glass pad fit",
    summary:
      uniqueGlassFits.length > 1
        ? uniqueGlassFits
            .map((fit) => fit.charAt(0).toUpperCase() + fit.slice(1))
            .join(" vs ")
        : `All ${uniqueGlassFits[0]}`,
    differs: uniqueGlassFits.length > 1,
  });

  const clothFits = skates.map(
    (s) => getMouseSkateEffectiveSurfaceFit(s, "cloth") ?? "unverified",
  );
  const uniqueClothFits = Array.from(new Set(clothFits));
  highlights.push({
    key: "cloth-fit",
    label: "Cloth pad fit",
    summary:
      uniqueClothFits.length > 1
        ? uniqueClothFits
            .map((fit) => fit.charAt(0).toUpperCase() + fit.slice(1))
            .join(" vs ")
        : `All ${uniqueClothFits[0]}`,
    differs: uniqueClothFits.length > 1,
  });

  const damping = skates.map((s) => Boolean(s.construction?.dampingLayer));
  const someDamped = damping.some(Boolean);
  const allDamped = damping.every(Boolean);
  if (someDamped) {
    const dampedNames = skates
      .filter((s) => Boolean(s.construction?.dampingLayer))
      .map((s) => s.name);
    highlights.push({
      key: "damping",
      label: "Damping layer",
      summary: allDamped
        ? "All include a damping layer"
        : `Included on ${dampedNames.join(" & ")}`,
      differs: !allDamped,
    });
  }

  return highlights;
}

export type MouseSkateStarterMatchup = {
  id: string;
  title: string;
  subtitle: string;
  slugs: string[];
};

/**
 * Generates up to 3 starter matchups strictly from currently published skates.
 */
export function buildMouseSkateStarterMatchups(
  skates: readonly MouseSkate[],
): MouseSkateStarterMatchup[] {
  if (skates.length < 2) return [];

  const matchups: MouseSkateStarterMatchup[] = [];
  const usedSignatures = new Set<string>();

  const addMatchup = (
    id: string,
    title: string,
    subtitle: string,
    picks: MouseSkate[],
  ) => {
    const unique = Array.from(new Map(picks.map((s) => [s.slug, s])).values()).slice(
      0,
      MOUSE_SKATE_COMPARE_LIMIT,
    );
    if (unique.length < 2) return;
    const sig = [...unique.map((s) => s.slug)].sort().join("|");
    if (usedSignatures.has(sig)) return;
    usedSignatures.add(sig);
    matchups.push({
      id,
      title,
      subtitle,
      slugs: unique.map((s) => s.slug),
    });
  };

  // 1. Material contrast: PTFE vs Hardened PTFE vs UHMWPE (dots if available)
  const ptfe = skates.find((s) => s.material === "ptfe" && s.shape === "dots") ??
    skates.find((s) => s.material === "ptfe");
  const hardened =
    skates.find((s) => s.material === "hardened-ptfe" && s.shape === "dots") ??
    skates.find((s) => s.material === "hardened-ptfe");
  const uhmwpe =
    skates.find((s) => s.material === "uhmwpe" && s.shape === "dots") ??
    skates.find((s) => s.material === "uhmwpe");
  const materialContrast = [ptfe, hardened, uhmwpe].filter(
    (s): s is MouseSkate => Boolean(s),
  );
  if (materialContrast.length >= 2) {
    addMatchup(
      "materials",
      "PTFE vs Hardened PTFE vs UHMWPE",
      "Compare contact materials across glide, durability, and surface fit",
      materialContrast,
    );
  }

  // 2. Form factor contrast within same family (e.g., Dots vs Donuts or Dots vs Full-size)
  for (const skate of skates) {
    const altShape = skates.find(
      (other) =>
        other.slug !== skate.slug &&
        isSameFamily(skate, other) &&
        skate.shape &&
        other.shape &&
        skate.shape !== other.shape,
    );
    if (altShape) {
      addMatchup(
        "form-factor",
        `${formatMouseSkateShape(skate.shape)} vs ${formatMouseSkateShape(altShape.shape)}`,
        `Same ${skate.series ?? skate.brand} family in two shapes`,
        [skate, altShape],
      );
      break;
    }
  }

  // 3. Glasspad-compatible options across brands
  const glassSkates: MouseSkate[] = [];
  const seenGlassBrands = new Set<string>();
  for (const skate of skates) {
    const fit = getMouseSkateEffectiveSurfaceFit(skate, "glass");
    if ((fit === "excellent" || fit === "good") && !seenGlassBrands.has(skate.brand)) {
      glassSkates.push(skate);
      seenGlassBrands.add(skate.brand);
      if (glassSkates.length === 3) break;
    }
  }
  if (glassSkates.length >= 2) {
    addMatchup(
      "glass-compatible",
      "Glasspad-compatible skates",
      "Compare hard-surface noise, wear resistance, and damping layers",
      glassSkates,
    );
  }

  // Fallback if small catalog (e.g. 2-3 items) didn't match above categories
  if (matchups.length === 0) {
    addMatchup(
      "catalog-pair",
      "Quick side-by-side comparison",
      "Compare specifications and surface fit across available skates",
      skates.slice(0, 3) as MouseSkate[],
    );
  }

  return matchups.slice(0, 3);
}
