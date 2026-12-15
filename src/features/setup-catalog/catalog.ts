export type SetupCategory = "mouse" | "keyboard" | "monitor" | "mousepad" | "iem";
export type SetupModel = { id: string; brand: string; model: string; source: string };
export type ReviewCatalogModel = {
  id: string;
  slug: string;
  brand: string;
  name: string;
  status?: "draft" | "published";
};

function modelKey(brand: string, model: string) {
  return [brand, model].map((text) =>
    text.normalize("NFKD").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "")
  ).join(":");
}

export function findCollidingPadIds(
  cloth: readonly { id: string }[],
  glass: readonly { id: string }[],
) {
  const clothIds = new Set(cloth.map((row) => row.id));
  const collisions = new Set<string>();
  for (const row of glass) {
    if (clothIds.has(row.id)) collisions.add(row.id);
  }
  return collisions;
}

export function reviewDerivedGearId(category: "mousepad" | "iem", recordId: string) {
  return `${category}:review:${recordId}`;
}

export function parseReviewDerivedGearId(id: string): { category: "mousepad" | "iem"; recordId: string } | null {
  if (id.startsWith("mousepad:review:")) {
    return { category: "mousepad", recordId: id.slice("mousepad:review:".length) };
  }
  if (id.startsWith("iem:review:")) {
    return { category: "iem", recordId: id.slice("iem:review:".length) };
  }
  return null;
}

function withPublishedModels(category: "mousepad" | "iem", curated: SetupModel[], candidates: ReviewCatalogModel[]) {
  const items = [...curated];
  const seen = new Set(items.map((item) => modelKey(item.brand, item.model)));
  const idCounts = new Map<string, number>();
  for (const row of candidates) {
    idCounts.set(row.id, (idCounts.get(row.id) ?? 0) + 1);
  }
  for (const row of candidates) {
    if ((idCounts.get(row.id) ?? 0) > 1) continue;
    if ((row.status ?? "published") !== "published") continue;
    const key = modelKey(row.brand, row.name);
    if (seen.has(key)) continue;
    seen.add(key);
    const section = category === "iem" ? "iems" : "mousepads";
    items.push({
      id: reviewDerivedGearId(category, row.id),
      brand: row.brand,
      model: row.name,
      source: `/${section}/${encodeURIComponent(row.slug)}`,
    });
  }
  return items;
}

export function isReviewDerivedGearId(id: string) {
  return parseReviewDerivedGearId(id) !== null;
}

export type ResolvedReviewGear = {
  category: "mousepad" | "iem";
  brand: string;
  model: string;
  source: string;
};

/**
 * Indexes review-derived gear IDs that are currently published and unambiguous.
 * Any mousepad/glasspad ID present in both catalogs (regardless of status) is
 * excluded so neither product can overwrite or impersonate the other.
 */
export function indexEligibleReviewGear({
  cloth,
  glass,
  iems,
}: {
  cloth: readonly ReviewCatalogModel[];
  glass: readonly ReviewCatalogModel[];
  iems: readonly ReviewCatalogModel[];
}) {
  const collidingPadIds = findCollidingPadIds(cloth, glass);
  const resolved = new Map<string, ResolvedReviewGear>();

  for (const row of [...cloth, ...glass]) {
    if (collidingPadIds.has(row.id) || (row.status ?? "published") !== "published") continue;
    resolved.set(reviewDerivedGearId("mousepad", row.id), {
      category: "mousepad",
      brand: row.brand,
      model: row.name,
      source: `/mousepads/${encodeURIComponent(row.slug)}`,
    });
  }

  for (const row of iems) {
    if ((row.status ?? "published") !== "published") continue;
    resolved.set(reviewDerivedGearId("iem", row.id), {
      category: "iem",
      brand: row.brand,
      model: row.name,
      source: `/iems/${encodeURIComponent(row.slug)}`,
    });
  }

  return resolved;
}

/**
 * Applies live published metadata for unambiguous review-derived gear while
 * preserving historical brand/model snapshots (with cleared review links) for
 * unavailable or colliding records. Curated gear is left untouched.
 */
export function resolveSetupReviewGear<T extends { gear: Partial<Record<SetupCategory, SetupModel>> }>(
  setups: T[],
  catalog: {
    cloth: readonly ReviewCatalogModel[];
    glass: readonly ReviewCatalogModel[];
    iems: readonly ReviewCatalogModel[];
  },
) {
  const resolved = indexEligibleReviewGear(catalog);
  for (const setup of setups) {
    for (const gear of Object.values(setup.gear)) {
      if (!gear || !isReviewDerivedGearId(gear.id)) continue;
      const live = resolved.get(gear.id);
      if (live) {
        gear.brand = live.brand;
        gear.model = live.model;
        gear.source = live.source;
      } else {
        gear.source = "";
      }
    }
  }
  return setups;
}

/** The curated order is for discovery in the setup picker, independent of review scores. */
export function buildSetupCatalog(
  rows: (SetupModel & { category: SetupCategory })[],
  pads: ReviewCatalogModel[],
  iems: ReviewCatalogModel[],
) {
  const models: Record<SetupCategory, SetupModel[]> = { mouse: [], keyboard: [], monitor: [], mousepad: [], iem: [] };
  for (const { category, id, brand, model, source } of rows) {
    if (isReviewDerivedGearId(id)) continue;
    models[category].push({ id, brand, model, source });
  }
  return {
    mouse: models.mouse,
    keyboard: models.keyboard,
    monitor: models.monitor,
    mousepad: withPublishedModels("mousepad", models.mousepad, pads),
    iem: withPublishedModels("iem", models.iem, iems),
  } satisfies Record<SetupCategory, SetupModel[]>;
}
