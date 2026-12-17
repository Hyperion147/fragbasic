import {
  mouseSkateSchema,
  mouseSkateWriteSchema,
  type MouseSkateInput,
  type MouseSkateWriteInput,
} from "@/schemas/accessory";
import {
  mouseSkateResearchManifestSchema,
  type ManifestRecord,
  type MouseSkateResearchManifest,
} from "@/schemas/mouse-skate-manifest";
import type {
  MouseSkateResearchCompleteness,
  MouseSkateRetailer,
  MouseSkateSource,
  MouseSkateVariant,
} from "@/types/accessory";

export type ExistingMouseSkateRecord = {
  id: string;
  slug: string;
  brand: string;
  name: string;
  status: "draft" | "published";
  data: Record<string, unknown>;
};

export type ImportConflictCode =
  | "duplicate-proposed-slug"
  | "duplicate-existing-slug"
  | "cross-slug-collision"
  | "slug-rename-disallowed"
  | "duplicate-identity"
  | "missing-existing-slug"
  | "unexpected-slug-collision"
  | "id-collision"
  | "material-conflict"
  | "shape-conflict"
  | "invalid-output-schema";

export type ImportConflict = {
  code: ImportConflictCode;
  slug: string;
  message: string;
};

export type ImportWarningCode =
  | "summary-mismatch"
  | "unknown-material"
  | "unknown-shape"
  | "ambiguous-variants"
  | "identity-disambiguation"
  | "naming-mismatch"
  | "unverified-image";

export type ImportWarning = {
  code: ImportWarningCode;
  slug?: string;
  message: string;
};

export type PlannedImportAction =
  | {
      action: "insert";
      slug: string;
      id: string;
      status: "draft";
      brand: string;
      name: string;
      data: MouseSkateInput;
      changes: string[];
    }
  | {
      action: "update";
      slug: string;
      id: string;
      status: "draft" | "published";
      brand: string;
      name: string;
      data: MouseSkateInput;
      changes: string[];
    }
  | {
      action: "skip";
      slug: string;
      id: string;
      status: "draft" | "published";
      reason: string;
    }
  | {
      action: "conflict";
      slug: string;
      reason: string;
      code: ImportConflictCode;
    };

export type ManifestValidationResult = {
  ok: boolean;
  manifest?: MouseSkateResearchManifest;
  schemaErrors: string[];
  conflicts: ImportConflict[];
  warnings: ImportWarning[];
  stats: {
    totalRecords: number;
    existingTargets: number;
    proposedNew: number;
    brands: number;
    unknownMaterial: number;
    unknownShape: number;
    ambiguousVariants: number;
    identityDisambiguation: number;
    unverifiedImages: number;
    indiaRetailerLinks: number;
  };
};

export type ImportPlanOptions = {
  /**
   * When false (default), a manifest entry with `existingSlug` that does not
   * exist in the target database is reported as a blocking conflict.
   * When true (disposable-DB bootstrap only), missing `existingSlug` entries
   * are planned as new draft inserts preserving their verified slug.
   */
  allowMissingExisting?: boolean;
};

export type ImportPlan = {
  ok: boolean;
  format: string;
  researchedAt: string;
  actions: PlannedImportAction[];
  conflicts: ImportConflict[];
  warnings: ImportWarning[];
  counts: {
    total: number;
    inserts: number;
    updates: number;
    skips: number;
    conflicts: number;
    warnings: number;
  };
};

const KNOWN_INDIA_STORES: Array<{ hostSuffix: string; name: string }> = [
  { hostSuffix: "nmpc.in", name: "NMPC" },
  { hostSuffix: "genesispc.in", name: "GenesisPC" },
  { hostSuffix: "waimers.in", name: "Waimers" },
  { hostSuffix: "ryugear.in", name: "RyuGear" },
  { hostSuffix: "meckeys.com", name: "Meckeys" },
];

const IDENTITY_NOTE_PATTERN =
  /\b(confirm|verify|alias|duplicate|confuse|merge|relationship|separate|split|discovery only)\b/i;

const VARIANT_SPEC_NOTE_PATTERN =
  /\b(may not apply|cannot be generalized|only|confirm.*thickness|recess fit|4mm|6mm|8mm|10mm)\b/i;

function normalizeToken(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function normalizeUrlKey(url: string) {
  try {
    const parsed = new URL(url);
    parsed.hash = "";
    const pathname = parsed.pathname.replace(/\/+$/, "") || "/";
    return `${parsed.protocol}//${parsed.hostname.toLowerCase()}${pathname}${parsed.search}`;
  } catch {
    return url.trim();
  }
}

function detectIndiaRetailers(record: ManifestRecord): MouseSkateRetailer[] {
  const retailers: MouseSkateRetailer[] = [];
  const seen = new Set<string>();

  for (const source of record.sources) {
    if (source.type !== "store") continue;
    let host: string;
    try {
      host = new URL(source.url).hostname.toLowerCase();
    } catch {
      continue;
    }

    const match = KNOWN_INDIA_STORES.find(
      (store) => host === store.hostSuffix || host.endsWith(`.${store.hostSuffix}`),
    );
    if (!match) continue;

    const key = normalizeUrlKey(source.url);
    if (seen.has(key)) continue;
    seen.add(key);

    retailers.push({
      name: match.name,
      region: "india",
      url: source.url,
      checkedAt: source.accessedAt,
    });
  }

  return retailers;
}

function variantSignature(variant: ManifestRecord["variants"][number]) {
  return JSON.stringify({
    diameterMm: variant.diameterMm ?? null,
    innerDiameterMm: variant.innerDiameterMm ?? null,
    lengthMm: variant.lengthMm ?? null,
    widthMm: variant.widthMm ?? null,
    thicknessMm: variant.thicknessMm ?? null,
    quantity: variant.quantity ?? null,
    color: variant.color ? normalizeToken(variant.color) : null,
  });
}

function mapManifestVariants(record: ManifestRecord): MouseSkateVariant[] {
  return record.variants.map((variant) => {
    const mapped: MouseSkateVariant = {};
    if (variant.label) mapped.label = variant.label;
    if (variant.sku) mapped.sku = variant.sku;
    if (variant.diameterMm !== undefined) mapped.diameterMm = variant.diameterMm;
    if (variant.innerDiameterMm !== undefined) {
      mapped.innerDiameterMm = variant.innerDiameterMm;
    }
    if (variant.lengthMm !== undefined) mapped.lengthMm = variant.lengthMm;
    if (variant.widthMm !== undefined) mapped.widthMm = variant.widthMm;
    if (variant.thicknessMm !== undefined) mapped.thicknessMm = variant.thicknessMm;
    if (variant.quantity !== undefined) mapped.quantity = variant.quantity;
    if (variant.quantityNote) mapped.quantityNote = variant.quantityNote;
    if (variant.color) mapped.color = variant.color;
    if (variant.compatibleMice && variant.compatibleMice.length > 0) {
      mapped.compatibleMice = variant.compatibleMice;
    }
    if (variant.notes) mapped.notes = variant.notes;
    return mapped;
  });
}

function extractVariantColors(record: ManifestRecord): string[] {
  const colors = record.variants
    .map((variant) => variant.color?.trim())
    .filter((color): color is string => Boolean(color));
  return Array.from(new Set(colors));
}

function computeCompleteness(
  record: ManifestRecord,
): MouseSkateResearchCompleteness {
  if (
    record.material === null ||
    record.shape === null ||
    (record.notes && IDENTITY_NOTE_PATTERN.test(record.notes))
  ) {
    return "needs-identity-verification";
  }

  const hasDimensions =
    record.shape === "mouse-specific" || record.variants.length > 0;
  if (
    hasDimensions &&
    record.description &&
    record.communitySummary &&
    record.sources.length > 0
  ) {
    return "partial";
  }

  return "stub";
}

function extractUnresolvedQuestions(record: ManifestRecord): string[] {
  const questions: string[] = [];
  if (record.material === null) {
    questions.push("Verify contact material before publishing.");
  }
  if (record.shape === null) {
    questions.push("Verify skate shape and exact SKU before publishing.");
  }
  if (record.shape !== "mouse-specific" && record.variants.length === 0) {
    questions.push("Verify dimensional variants, thickness, and pack quantity.");
  }
  if (record.image.rights !== "approved") {
    questions.push("Obtain usage rights and upload approved product image.");
  }
  if (record.notes?.trim()) {
    questions.push(record.notes.trim());
  }
  return Array.from(new Set(questions));
}

function stableNormalize(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(stableNormalize);
  }
  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, entryValue]) => entryValue !== undefined)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, entryValue]) => [key, stableNormalize(entryValue)]);
    return Object.fromEntries(entries);
  }
  return value;
}

function deepEqual(left: unknown, right: unknown): boolean {
  return JSON.stringify(stableNormalize(left)) === JSON.stringify(stableNormalize(right));
}

export function validateMouseSkateManifest(raw: unknown): ManifestValidationResult {
  const parsed = mouseSkateResearchManifestSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      schemaErrors: parsed.error.issues.map((issue) => {
        const path = issue.path.length > 0 ? `${issue.path.join(".")}: ` : "";
        return `${path}${issue.message}`;
      }),
      conflicts: [],
      warnings: [],
      stats: {
        totalRecords: 0,
        existingTargets: 0,
        proposedNew: 0,
        brands: 0,
        unknownMaterial: 0,
        unknownShape: 0,
        ambiguousVariants: 0,
        identityDisambiguation: 0,
        unverifiedImages: 0,
        indiaRetailerLinks: 0,
      },
    };
  }

  const manifest = parsed.data;
  const conflicts: ImportConflict[] = [];
  const warnings: ImportWarning[] = [];

  const seenProposed = new Map<string, number>();
  const seenExisting = new Map<string, number>();
  const seenIdentities = new Map<string, string>();
  const allProposed = new Set(manifest.records.map((record) => record.proposedSlug));

  let unknownMaterial = 0;
  let unknownShape = 0;
  let ambiguousVariants = 0;
  let identityDisambiguation = 0;
  let unverifiedImages = 0;
  let indiaRetailerLinks = 0;

  for (const [index, record] of manifest.records.entries()) {
    if (seenProposed.has(record.proposedSlug)) {
      conflicts.push({
        code: "duplicate-proposed-slug",
        slug: record.proposedSlug,
        message: `Duplicate proposedSlug "${record.proposedSlug}" at record #${index + 1} (first seen at #${seenProposed.get(record.proposedSlug)! + 1}).`,
      });
    } else {
      seenProposed.set(record.proposedSlug, index);
    }

    if (record.existingSlug) {
      if (seenExisting.has(record.existingSlug)) {
        conflicts.push({
          code: "duplicate-existing-slug",
          slug: record.existingSlug,
          message: `Duplicate existingSlug "${record.existingSlug}" at record #${index + 1} (first seen at #${seenExisting.get(record.existingSlug)! + 1}).`,
        });
      } else {
        seenExisting.set(record.existingSlug, index);
      }

      if (record.existingSlug !== record.proposedSlug) {
        conflicts.push({
          code: "slug-rename-disallowed",
          slug: record.existingSlug,
          message: `Record "${record.proposedSlug}" attempts to rename existingSlug "${record.existingSlug}". Preserve existing URLs.`,
        });
        if (allProposed.has(record.existingSlug)) {
          conflicts.push({
            code: "cross-slug-collision",
            slug: record.existingSlug,
            message: `existingSlug "${record.existingSlug}" collides with another record's proposedSlug.`,
          });
        }
      }
    }

    const identityKey = `${normalizeToken(record.brand)}::${normalizeToken(record.name)}`;
    if (seenIdentities.has(identityKey)) {
      conflicts.push({
        code: "duplicate-identity",
        slug: record.proposedSlug,
        message: `Conflicting identity "${record.brand} ${record.name}" duplicates "${seenIdentities.get(identityKey)}".`,
      });
    } else {
      seenIdentities.set(identityKey, record.proposedSlug);
    }

    if (record.material === null) {
      unknownMaterial += 1;
      warnings.push({
        code: "unknown-material",
        slug: record.proposedSlug,
        message: "Material is null (unknown); kept null without guessing.",
      });
    }

    if (record.shape === null) {
      unknownShape += 1;
      warnings.push({
        code: "unknown-shape",
        slug: record.proposedSlug,
        message: "Shape is null (unknown); kept null without guessing.",
      });
    }

    // Variant ambiguity checks
    const variantSigs = new Set<string>();
    let recordHasAmbiguousVariant = false;
    for (const variant of record.variants) {
      const sig = variantSignature(variant);
      if (variantSigs.has(sig)) {
        recordHasAmbiguousVariant = true;
        warnings.push({
          code: "ambiguous-variants",
          slug: record.proposedSlug,
          message: `Duplicate variant entry detected (${sig}).`,
        });
      }
      variantSigs.add(sig);

      const hasDimension =
        variant.diameterMm !== undefined ||
        variant.thicknessMm !== undefined ||
        variant.lengthMm !== undefined ||
        variant.widthMm !== undefined;
      if (!hasDimension) {
        recordHasAmbiguousVariant = true;
        warnings.push({
          code: "ambiguous-variants",
          slug: record.proposedSlug,
          message: "Variant lacks dimensional measurements (diameter/thickness).",
        });
      }
    }

    if (
      record.shape &&
      record.shape !== "mouse-specific" &&
      record.variants.length === 0
    ) {
      recordHasAmbiguousVariant = true;
      warnings.push({
        code: "ambiguous-variants",
        slug: record.proposedSlug,
        message: `Universal ${record.shape} entry has no verified dimensional variants yet.`,
      });
    } else if (
      record.variants.length > 1 &&
      record.notes &&
      VARIANT_SPEC_NOTE_PATTERN.test(record.notes)
    ) {
      recordHasAmbiguousVariant = true;
      warnings.push({
        code: "ambiguous-variants",
        slug: record.proposedSlug,
        message: `Variant-specific caveat recorded: ${record.notes}`,
      });
    }
    if (recordHasAmbiguousVariant) {
      ambiguousVariants += 1;
    }

    if (
      (record.notes && IDENTITY_NOTE_PATTERN.test(record.notes)) ||
      (record.description && IDENTITY_NOTE_PATTERN.test(record.description))
    ) {
      identityDisambiguation += 1;
      warnings.push({
        code: "identity-disambiguation",
        slug: record.proposedSlug,
        message: record.notes ?? record.description ?? "Identity verification required.",
      });
    }

    if (record.image.rights !== "approved") {
      unverifiedImages += 1;
      warnings.push({
        code: "unverified-image",
        slug: record.proposedSlug,
        message: `Candidate image rights are "${record.image.rights}"; will not be promoted to images.main.`,
      });
    }

    indiaRetailerLinks += detectIndiaRetailers(record).length;
  }

  const existingTargets = manifest.records.filter((r) => r.existingSlug !== null).length;
  const proposedNew = manifest.records.length - existingTargets;
  const brands = new Set(manifest.records.map((r) => r.brand)).size;

  if (manifest.summary) {
    if (manifest.summary.draftEntries !== manifest.records.length) {
      warnings.push({
        code: "summary-mismatch",
        message: `summary.draftEntries (${manifest.summary.draftEntries}) differs from records.length (${manifest.records.length}).`,
      });
    }
    if (manifest.summary.existingEntriesToPatch !== existingTargets) {
      warnings.push({
        code: "summary-mismatch",
        message: `summary.existingEntriesToPatch (${manifest.summary.existingEntriesToPatch}) differs from actual (${existingTargets}).`,
      });
    }
    if (manifest.summary.proposedNewEntries !== proposedNew) {
      warnings.push({
        code: "summary-mismatch",
        message: `summary.proposedNewEntries (${manifest.summary.proposedNewEntries}) differs from actual (${proposedNew}).`,
      });
    }
    if (manifest.summary.brands !== brands) {
      warnings.push({
        code: "summary-mismatch",
        message: `summary.brands (${manifest.summary.brands}) differs from actual (${brands}).`,
      });
    }
  }

  return {
    ok: conflicts.length === 0,
    manifest,
    schemaErrors: [],
    conflicts,
    warnings,
    stats: {
      totalRecords: manifest.records.length,
      existingTargets,
      proposedNew,
      brands,
      unknownMaterial,
      unknownShape,
      ambiguousVariants,
      identityDisambiguation,
      unverifiedImages,
      indiaRetailerLinks,
    },
  };
}

function buildNewSkateData(
  record: ManifestRecord,
  manifest: MouseSkateResearchManifest,
): MouseSkateInput {
  const variants = mapManifestVariants(record);
  const colors = extractVariantColors(record);
  const indiaRetailers = detectIndiaRetailers(record);
  const unresolvedQuestions = extractUnresolvedQuestions(record);

  const sources: MouseSkateSource[] = record.sources.map((source) => ({
    label: source.label,
    type: source.type,
    url: source.url,
    accessedAt: source.accessedAt,
    ...(source.note ? { note: source.note } : {}),
    ...(source.testingConditions ? { testingConditions: source.testingConditions } : {}),
  }));

  const candidateData: Record<string, unknown> = {
    id: record.proposedSlug,
    slug: record.proposedSlug,
    brand: record.brand,
    name: record.name,
    ...(record.series ? { series: record.series } : {}),
    material: record.material,
    ...(record.materialDetail ? { materialDetail: record.materialDetail } : {}),
    shape: record.shape,
    ...(record.construction ? { construction: record.construction } : {}),
    variants,
    ...(colors.length > 0 ? { colors } : {}),
    images: {
      main: null,
      candidate: {
        sourcePage: record.image.sourcePage,
        assetUrl: record.image.assetUrl,
        rights: record.image.rights,
        status: record.image.status,
        assetRetrieval: record.image.assetRetrieval,
        ...(record.image.attribution ? { attribution: record.image.attribution } : {}),
        ...(record.image.copyrightHolder
          ? { copyrightHolder: record.image.copyrightHolder }
          : {}),
        ...(record.image.productCorrespondence
          ? { productCorrespondence: record.image.productCorrespondence }
          : {}),
        ...(record.image.verifiedAt ? { verifiedAt: record.image.verifiedAt } : {}),
        ...(record.image.notes ? { notes: record.image.notes } : {}),
      },
    },
    description: record.description,
    ...(record.specs ? { specs: record.specs } : {}),
    ratings: record.performanceRatings,
    ...(record.performanceProfile ? { performanceProfile: record.performanceProfile } : {}),
    surfaceFit: record.surfaceFit ?? null,
    surfacePerformance: record.surfacePerformance ?? null,
    ...(indiaRetailers.length > 0
      ? {
          availability: {
            india: "unknown",
            retailers: indiaRetailers,
          },
        }
      : {}),
    bestFor: record.bestFor ?? [],
    avoidIf: record.avoidIf ?? [],
    notes: record.notes,
    communitySummary: record.communitySummary,
    sources,
    research: {
      reviewCoverage: record.reviewCoverage,
      confidence: "unverified",
      completeness: computeCompleteness(record),
      manifestFormat: manifest.format,
      researchedAt: manifest.researchedAt,
      ...(unresolvedQuestions.length > 0 ? { unresolvedQuestions } : {}),
    },
  };

  return mouseSkateSchema.parse(candidateData);
}

function mergeSources(
  existingSources: MouseSkateSource[],
  incomingSources: ManifestRecord["sources"],
): { sources: MouseSkateSource[]; added: number; updated: number } {
  const merged = existingSources.map((source) => ({ ...source }));
  const byKey = new Map<string, number>();

  merged.forEach((source, index) => {
    const key = source.url
      ? `url:${normalizeUrlKey(source.url)}`
      : `label:${source.type}:${normalizeToken(source.label)}`;
    byKey.set(key, index);
  });

  let added = 0;
  let updated = 0;

  for (const incoming of incomingSources) {
    const key = `url:${normalizeUrlKey(incoming.url)}`;
    const existingIndex = byKey.get(key);
    if (existingIndex !== undefined) {
      let changed = false;
      const nextSource = { ...merged[existingIndex] };
      if (!nextSource.accessedAt && incoming.accessedAt) {
        nextSource.accessedAt = incoming.accessedAt;
        changed = true;
      }
      if (!nextSource.note && incoming.note) {
        nextSource.note = incoming.note;
        changed = true;
      }
      if (!nextSource.testingConditions && incoming.testingConditions) {
        nextSource.testingConditions = incoming.testingConditions;
        changed = true;
      }
      if (changed) {
        merged[existingIndex] = nextSource;
        updated += 1;
      }
      continue;
    }

    byKey.set(key, merged.length);
    merged.push({
      label: incoming.label,
      type: incoming.type,
      url: incoming.url,
      accessedAt: incoming.accessedAt,
      ...(incoming.note ? { note: incoming.note } : {}),
      ...(incoming.testingConditions
        ? { testingConditions: incoming.testingConditions }
        : {}),
    });
    added += 1;
  }

  return { sources: merged, added, updated };
}

function mergeRetailers(
  existingRetailers: MouseSkateRetailer[],
  incomingRetailers: MouseSkateRetailer[],
): { retailers: MouseSkateRetailer[]; added: number } {
  const merged = existingRetailers.map((retailer) => ({ ...retailer }));
  const seen = new Set(
    merged.map((retailer) =>
      retailer.url
        ? `url:${normalizeUrlKey(retailer.url)}`
        : `name:${normalizeToken(retailer.name)}`,
    ),
  );

  let added = 0;
  for (const retailer of incomingRetailers) {
    const key = retailer.url
      ? `url:${normalizeUrlKey(retailer.url)}`
      : `name:${normalizeToken(retailer.name)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(retailer);
    added += 1;
  }

  return { retailers: merged, added };
}

function mergeExistingRecord(
  existing: ExistingMouseSkateRecord,
  record: ManifestRecord,
  manifest: MouseSkateResearchManifest,
  warnings: ImportWarning[],
): {
  conflict?: ImportConflict;
  data?: MouseSkateInput;
  changes: string[];
} {
  const changes: string[] = [];
  const next: Record<string, unknown> = structuredClone(existing.data);

  // Preserve identity & editorial naming; warn if manifest differs.
  next.id = existing.id;
  next.slug = existing.slug;
  next.brand = existing.brand;
  next.name = existing.name;

  if (
    existing.brand !== record.brand ||
    existing.name !== record.name
  ) {
    warnings.push({
      code: "naming-mismatch",
      slug: existing.slug,
      message: `Preserved existing name "${existing.brand} ${existing.name}" (manifest listed "${record.brand} ${record.name}").`,
    });
  }

  // Material: normalize legacy "titanium" only when backed by product-specific
  // official or retailer specification sources; fill if unknown; conflict if
  // an incompatible valid material is already persisted.
  const currentMaterial =
    typeof next.material === "string" ? next.material : null;
  const hasMaterialEvidence = record.sources.some(
    (source) => source.type === "official" || source.type === "store",
  );
  if (currentMaterial === "titanium" && record.material) {
    if (hasMaterialEvidence) {
      next.material = record.material;
      changes.push(`material (titanium -> ${record.material})`);
    } else {
      return {
        conflict: {
          code: "material-conflict",
          slug: existing.slug,
          message: `Legacy material "titanium" cannot be normalized to "${record.material}" without product-specific official or store evidence.`,
        },
        changes,
      };
    }
  } else if (currentMaterial === null && record.material !== null) {
    next.material = record.material;
    changes.push(`material (null -> ${record.material})`);
  } else if (
    currentMaterial !== null &&
    record.material !== null &&
    currentMaterial !== record.material
  ) {
    return {
      conflict: {
        code: "material-conflict",
        slug: existing.slug,
        message: `Existing material "${currentMaterial}" conflicts with manifest material "${record.material}".`,
      },
      changes,
    };
  }

  // Shape: fill if unknown, conflict if incompatible valid shape.
  const currentShape = typeof next.shape === "string" ? next.shape : null;
  if (currentShape === null && record.shape !== null) {
    next.shape = record.shape;
    changes.push(`shape (null -> ${record.shape})`);
  } else if (
    currentShape !== null &&
    record.shape !== null &&
    currentShape !== record.shape
  ) {
    return {
      conflict: {
        code: "shape-conflict",
        slug: existing.slug,
        message: `Existing shape "${currentShape}" conflicts with manifest shape "${record.shape}".`,
      },
      changes,
    };
  }

  // Description: fill only if missing/empty.
  const currentDescription =
    typeof next.description === "string" ? next.description.trim() : "";
  if (!currentDescription && record.description?.trim()) {
    next.description = record.description;
    changes.push("description");
  }

  // Variants: fill only if missing/empty.
  const currentVariants = Array.isArray(next.variants) ? next.variants : [];
  const incomingVariants = mapManifestVariants(record);
  if (currentVariants.length === 0 && incomingVariants.length > 0) {
    next.variants = incomingVariants;
    changes.push(`variants (+${incomingVariants.length})`);
  }

  // Colors: fill only if missing/empty.
  const currentColors = Array.isArray(next.colors) ? next.colors : [];
  const incomingColors = extractVariantColors(record);
  if (currentColors.length === 0 && incomingColors.length > 0) {
    next.colors = incomingColors;
    changes.push(`colors (+${incomingColors.length})`);
  }

  // Candidate image reference: store/update candidate metadata without touching approved images.main.
  const currentImages =
    next.images && typeof next.images === "object"
      ? ({ ...(next.images as Record<string, unknown>) } as Record<string, unknown>)
      : {};
  const nextCandidate = {
    sourcePage: record.image.sourcePage,
    assetUrl: record.image.assetUrl,
    rights: record.image.rights,
    status: record.image.status,
    assetRetrieval: record.image.assetRetrieval,
    ...(record.image.attribution ? { attribution: record.image.attribution } : {}),
    ...(record.image.copyrightHolder
      ? { copyrightHolder: record.image.copyrightHolder }
      : {}),
    ...(record.image.productCorrespondence
      ? { productCorrespondence: record.image.productCorrespondence }
      : {}),
    ...(record.image.verifiedAt ? { verifiedAt: record.image.verifiedAt } : {}),
    ...(record.image.notes ? { notes: record.image.notes } : {}),
  };
  if (!deepEqual(currentImages.candidate, nextCandidate)) {
    currentImages.candidate = nextCandidate;
    next.images = currentImages;
    changes.push("images.candidate");
  }

  // Non-destructively fill series, materialDetail, construction, specs, surfaceFit,
  // surfacePerformance, bestFor, and avoidIf when missing on the existing record.
  if (!next.series && record.series) {
    next.series = record.series;
    changes.push("series");
  }
  if (!next.materialDetail && record.materialDetail) {
    next.materialDetail = record.materialDetail;
    changes.push("materialDetail");
  }
  if (!next.construction && record.construction) {
    next.construction = record.construction;
    changes.push("construction");
  }
  if (!next.specs && record.specs) {
    next.specs = record.specs;
    changes.push("specs");
  }
  if (!next.performanceProfile && record.performanceProfile) {
    next.performanceProfile = record.performanceProfile;
    changes.push("performanceProfile");
  }
  if (!next.surfaceFit && record.surfaceFit) {
    next.surfaceFit = record.surfaceFit;
    changes.push("surfaceFit");
  }
  if (!next.surfacePerformance && record.surfacePerformance) {
    next.surfacePerformance = record.surfacePerformance;
    changes.push("surfacePerformance");
  }
  const currentBestFor = Array.isArray(next.bestFor) ? next.bestFor : [];
  if (currentBestFor.length === 0 && record.bestFor && record.bestFor.length > 0) {
    next.bestFor = record.bestFor;
    changes.push(`bestFor (+${record.bestFor.length})`);
  }
  const currentAvoidIf = Array.isArray(next.avoidIf) ? next.avoidIf : [];
  if (currentAvoidIf.length === 0 && record.avoidIf && record.avoidIf.length > 0) {
    next.avoidIf = record.avoidIf;
    changes.push(`avoidIf (+${record.avoidIf.length})`);
  }

  // Preserve editorial communitySummary & notes; only fill if currently blank.
  const currentSummary =
    typeof next.communitySummary === "string" ? next.communitySummary.trim() : "";
  if (!currentSummary && record.communitySummary?.trim()) {
    next.communitySummary = record.communitySummary;
    changes.push("communitySummary");
  }

  const currentNotes = typeof next.notes === "string" ? next.notes.trim() : "";
  if (!currentNotes && record.notes?.trim()) {
    next.notes = record.notes;
    changes.push("notes");
  }

  // Merge sources non-destructively.
  const currentSources = Array.isArray(next.sources)
    ? (next.sources as MouseSkateSource[])
    : [];
  const mergedSources = mergeSources(currentSources, record.sources);
  if (mergedSources.added > 0 || mergedSources.updated > 0) {
    next.sources = mergedSources.sources;
    const parts: string[] = [];
    if (mergedSources.added > 0) parts.push(`+${mergedSources.added}`);
    if (mergedSources.updated > 0) parts.push(`~${mergedSources.updated}`);
    changes.push(`sources (${parts.join(", ")})`);
  }

  // Merge Indian retailers non-destructively.
  const incomingIndiaRetailers = detectIndiaRetailers(record);
  if (incomingIndiaRetailers.length > 0) {
    const currentAvailability =
      next.availability && typeof next.availability === "object"
        ? ({ ...(next.availability as Record<string, unknown>) } as Record<string, unknown>)
        : {};
    const currentRetailers = Array.isArray(currentAvailability.retailers)
      ? (currentAvailability.retailers as MouseSkateRetailer[])
      : [];
    const mergedRetailers = mergeRetailers(currentRetailers, incomingIndiaRetailers);
    if (mergedRetailers.added > 0) {
      currentAvailability.india = currentAvailability.india ?? "unknown";
      currentAvailability.retailers = mergedRetailers.retailers;
      next.availability = currentAvailability;
      changes.push(`availability.retailers (+${mergedRetailers.added})`);
    }
  }

  // Merge research provenance while preserving higher editorial confidence/verifiedFields.
  const currentResearch =
    next.research && typeof next.research === "object"
      ? ({ ...(next.research as Record<string, unknown>) } as Record<string, unknown>)
      : {};
  const existingQuestions = Array.isArray(currentResearch.unresolvedQuestions)
    ? (currentResearch.unresolvedQuestions as string[])
    : [];
  const mergedQuestions = Array.from(
    new Set([...existingQuestions, ...extractUnresolvedQuestions(record)]),
  );

  const nextResearch: Record<string, unknown> = {
    ...currentResearch,
    reviewCoverage:
      currentResearch.reviewCoverage === "verified"
        ? "verified"
        : record.reviewCoverage,
    confidence: currentResearch.confidence ?? "unverified",
    completeness: currentResearch.completeness ?? computeCompleteness(record),
    manifestFormat: manifest.format,
    researchedAt: manifest.researchedAt,
    ...(mergedQuestions.length > 0 ? { unresolvedQuestions: mergedQuestions } : {}),
  };

  if (!deepEqual(currentResearch, nextResearch)) {
    next.research = nextResearch;
    changes.push("research");
  }

  const parsed = mouseSkateSchema.safeParse(next);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return {
      conflict: {
        code: "invalid-output-schema",
        slug: existing.slug,
        message: `Merged record failed Zod validation at ${issue?.path.join(".") || "data"}: ${issue?.message ?? "invalid"}`,
      },
      changes,
    };
  }

  return { data: parsed.data, changes };
}

export function planMouseSkateImport(
  manifest: MouseSkateResearchManifest,
  existingRows: readonly ExistingMouseSkateRecord[],
  options: ImportPlanOptions = {},
): ImportPlan {
  const validation = validateMouseSkateManifest(manifest);
  const conflicts: ImportConflict[] = [...validation.conflicts];
  const warnings: ImportWarning[] = [...validation.warnings];
  const actions: PlannedImportAction[] = [];

  const conflictSlugs = new Set(conflicts.map((conflict) => conflict.slug));
  const existingBySlug = new Map(existingRows.map((row) => [row.slug, row]));
  const existingById = new Map(existingRows.map((row) => [row.id, row]));

  for (const record of manifest.records) {
    const targetSlug = record.existingSlug ?? record.proposedSlug;

    if (conflictSlugs.has(record.proposedSlug) || (record.existingSlug && conflictSlugs.has(record.existingSlug))) {
      const matchingConflict = conflicts.find(
        (conflict) =>
          conflict.slug === record.proposedSlug ||
          conflict.slug === record.existingSlug,
      )!;
      actions.push({
        action: "conflict",
        slug: targetSlug,
        code: matchingConflict.code,
        reason: matchingConflict.message,
      });
      continue;
    }

    const existing = existingBySlug.get(targetSlug);

    if (record.existingSlug) {
      if (!existing) {
        if (!options.allowMissingExisting) {
          const conflict: ImportConflict = {
            code: "missing-existing-slug",
            slug: record.existingSlug,
            message: `Expected existing record "${record.existingSlug}" was not found in mouse_skates.`,
          };
          conflicts.push(conflict);
          actions.push({
            action: "conflict",
            slug: record.existingSlug,
            code: conflict.code,
            reason: conflict.message,
          });
          continue;
        }

        // Disposable bootstrap fallback when explicitly opted in.
        if (existingById.has(record.existingSlug)) {
          const conflict: ImportConflict = {
            code: "id-collision",
            slug: record.existingSlug,
            message: `Cannot insert missing existingSlug "${record.existingSlug}" because another row already uses id "${record.existingSlug}".`,
          };
          conflicts.push(conflict);
          actions.push({
            action: "conflict",
            slug: record.existingSlug,
            code: conflict.code,
            reason: conflict.message,
          });
          continue;
        }

        const data = buildNewSkateData(record, manifest);
        const writeCheck = mouseSkateWriteSchema.safeParse({
          status: "draft",
          data,
        });
        if (!writeCheck.success) {
          const conflict: ImportConflict = {
            code: "invalid-output-schema",
            slug: record.existingSlug,
            message: writeCheck.error.issues[0]?.message ?? "Invalid output record",
          };
          conflicts.push(conflict);
          actions.push({
            action: "conflict",
            slug: record.existingSlug,
            code: conflict.code,
            reason: conflict.message,
          });
          continue;
        }

        actions.push({
          action: "insert",
          slug: record.existingSlug,
          id: record.existingSlug,
          status: "draft",
          brand: record.brand,
          name: record.name,
          data: writeCheck.data.data,
          changes: ["new draft (missing existingSlug bootstrap)"],
        });
        continue;
      }

      // Existing record matched by verified slug!
      const merged = mergeExistingRecord(existing, record, manifest, warnings);
      if (merged.conflict) {
        conflicts.push(merged.conflict);
        actions.push({
          action: "conflict",
          slug: existing.slug,
          code: merged.conflict.code,
          reason: merged.conflict.message,
        });
        continue;
      }

      const writeCheck = mouseSkateWriteSchema.safeParse({
        status: existing.status,
        data: merged.data,
      });
      if (!writeCheck.success) {
        const conflict: ImportConflict = {
          code: "invalid-output-schema",
          slug: existing.slug,
          message: writeCheck.error.issues[0]?.message ?? "Invalid merged write payload",
        };
        conflicts.push(conflict);
        actions.push({
          action: "conflict",
          slug: existing.slug,
          code: conflict.code,
          reason: conflict.message,
        });
        continue;
      }

      if (merged.changes.length === 0 || deepEqual(existing.data, writeCheck.data.data)) {
        actions.push({
          action: "skip",
          slug: existing.slug,
          id: existing.id,
          status: existing.status,
          reason: "already up to date",
        });
      } else {
        actions.push({
          action: "update",
          slug: existing.slug,
          id: existing.id,
          status: existing.status,
          brand: existing.brand,
          name: existing.name,
          data: writeCheck.data.data,
          changes: merged.changes,
        });
      }
      continue;
    }

    // Proposed new entry (existingSlug === null)
    if (existing) {
      // Idempotency: if an already-imported (or same-brand) record occupies this slug, merge safely;
      // if a different brand already owns this slug, flag a conflict!
      if (normalizeToken(existing.brand) !== normalizeToken(record.brand)) {
        const conflict: ImportConflict = {
          code: "unexpected-slug-collision",
          slug: record.proposedSlug,
          message: `Proposed new slug "${record.proposedSlug}" (${record.brand}) collides with existing row "${existing.brand} ${existing.name}".`,
        };
        conflicts.push(conflict);
        actions.push({
          action: "conflict",
          slug: record.proposedSlug,
          code: conflict.code,
          reason: conflict.message,
        });
        continue;
      }

      const merged = mergeExistingRecord(existing, record, manifest, warnings);
      if (merged.conflict) {
        conflicts.push(merged.conflict);
        actions.push({
          action: "conflict",
          slug: existing.slug,
          code: merged.conflict.code,
          reason: merged.conflict.message,
        });
        continue;
      }

      const writeCheck = mouseSkateWriteSchema.safeParse({
        status: existing.status,
        data: merged.data,
      });
      if (!writeCheck.success) {
        const conflict: ImportConflict = {
          code: "invalid-output-schema",
          slug: existing.slug,
          message: writeCheck.error.issues[0]?.message ?? "Invalid merged write payload",
        };
        conflicts.push(conflict);
        actions.push({
          action: "conflict",
          slug: existing.slug,
          code: conflict.code,
          reason: conflict.message,
        });
        continue;
      }

      if (merged.changes.length === 0 || deepEqual(existing.data, writeCheck.data.data)) {
        actions.push({
          action: "skip",
          slug: existing.slug,
          id: existing.id,
          status: existing.status,
          reason: "already up to date",
        });
      } else {
        actions.push({
          action: "update",
          slug: existing.slug,
          id: existing.id,
          status: existing.status,
          brand: existing.brand,
          name: existing.name,
          data: writeCheck.data.data,
          changes: merged.changes,
        });
      }
      continue;
    }

    if (existingById.has(record.proposedSlug)) {
      const colliding = existingById.get(record.proposedSlug)!;
      const conflict: ImportConflict = {
        code: "id-collision",
        slug: record.proposedSlug,
        message: `Proposed new id "${record.proposedSlug}" collides with existing row slug "${colliding.slug}".`,
      };
      conflicts.push(conflict);
      actions.push({
        action: "conflict",
        slug: record.proposedSlug,
        code: conflict.code,
        reason: conflict.message,
      });
      continue;
    }

    const data = buildNewSkateData(record, manifest);
    const writeCheck: { success: true; data: MouseSkateWriteInput } | { success: false; error: { issues: Array<{ message?: string }> } } =
      mouseSkateWriteSchema.safeParse({
        status: "draft",
        data,
      });
    if (!writeCheck.success) {
      const conflict: ImportConflict = {
        code: "invalid-output-schema",
        slug: record.proposedSlug,
        message: writeCheck.error.issues[0]?.message ?? "Invalid output record",
      };
      conflicts.push(conflict);
      actions.push({
        action: "conflict",
        slug: record.proposedSlug,
        code: conflict.code,
        reason: conflict.message,
      });
      continue;
    }

    actions.push({
      action: "insert",
      slug: record.proposedSlug,
      id: record.proposedSlug,
      status: "draft",
      brand: record.brand,
      name: record.name,
      data: writeCheck.data.data,
      changes: ["new draft"],
    });
  }

  const counts = {
    total: manifest.records.length,
    inserts: actions.filter((a) => a.action === "insert").length,
    updates: actions.filter((a) => a.action === "update").length,
    skips: actions.filter((a) => a.action === "skip").length,
    conflicts: actions.filter((a) => a.action === "conflict").length,
    warnings: warnings.length,
  };

  return {
    ok: conflicts.length === 0,
    format: manifest.format,
    researchedAt: manifest.researchedAt,
    actions,
    conflicts,
    warnings,
    counts,
  };
}
