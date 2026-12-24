export type CmsStatus = "draft" | "published";

export type CmsCatalogRow = {
  id: string;
  slug: string;
  status: CmsStatus;
  brand?: string;
  name?: string;
  title?: string;
  leftSlug?: string;
  rightSlug?: string;
  data?: unknown;
  updatedAt?: string | Date;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export function catalogImageUrl(data: unknown): string | null {
  if (!isRecord(data)) return null;
  const images = data.images;
  if (!isRecord(images) || typeof images.main !== "string" || !images.main) {
    return null;
  }
  return images.main;
}

export function catalogPriceLabel(data: unknown): string | null {
  if (!isRecord(data)) return null;

  const price = data.price;
  if (isRecord(price)) {
    if (typeof price.inr === "number") return `INR ${price.inr}`;
    if (typeof price.usd === "number") return `USD ${price.usd}`;
  }

  const buying = data.buying;
  if (isRecord(buying)) {
    if (typeof buying.priceInr === "number") return `INR ${buying.priceInr}`;
    if (typeof buying.priceUsd === "number") return `USD ${buying.priceUsd}`;
  }

  const availability = data.availability;
  if (isRecord(availability) && typeof availability.priceInr === "number") {
    return `INR ${availability.priceInr}`;
  }

  if (typeof data.priceTier === "string") return data.priceTier;
  return null;
}

export function catalogSpecLabel(data: unknown): string | null {
  if (!isRecord(data)) return null;
  const parts: string[] = [];

  if (typeof data.category === "string") parts.push(data.category);
  if (typeof data.surface === "string") parts.push(data.surface);
  if (typeof data.driverType === "string") parts.push(data.driverType);
  if (typeof data.soundSignature === "string") parts.push(data.soundSignature);
  if (typeof data.material === "string") parts.push(data.material);
  if (typeof data.shape === "string") parts.push(data.shape);

  const feel = data.feel;
  if (isRecord(feel) && typeof feel.speed === "number" && typeof feel.control === "number") {
    parts.push(`SPD ${feel.speed} · CTL ${feel.control}`);
  }

  const ratings = data.ratings;
  if (isRecord(ratings) && typeof ratings.fragbasic === "number") {
    parts.push(`Score ${ratings.fragbasic}`);
  }

  return parts.length ? parts.slice(0, 3).join(" · ") : null;
}

export function catalogRowCountLabel(count: number, source = "the database") {
  return `${count} ${count === 1 ? "row" : "rows"} from ${source}`;
}

export function catalogUpdatedAt(row: {
  updatedAt?: string | Date;
  data?: unknown;
}): string | Date | undefined {
  if (row.updatedAt) return row.updatedAt;
  if (isRecord(row.data) && typeof row.data.updatedAt === "string") {
    return row.data.updatedAt;
  }
  return undefined;
}

export function catalogSearchText(row: CmsCatalogRow): string {
  return [
    row.brand,
    row.name,
    row.title,
    row.slug,
    row.leftSlug,
    row.rightSlug,
    row.status,
    catalogSpecLabel(row.data),
    catalogPriceLabel(row.data),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

export function uniqueCopySlug(base: string, existing: Iterable<string>) {
  const taken = new Set(existing);
  const stem = `${base}-copy`;
  if (!taken.has(stem)) return stem;
  let index = 2;
  while (taken.has(`${stem}-${index}`)) index += 1;
  return `${stem}-${index}`;
}

export function cloneCatalogData(
  data: unknown,
  nextSlug: string,
): Record<string, unknown> {
  const source = isRecord(data) ? structuredClone(data) : {};
  if (typeof source.id === "string") source.id = nextSlug;
  if (typeof source.slug === "string") source.slug = nextSlug;
  if (typeof source.name === "string" && !source.name.endsWith(" Copy")) {
    source.name = `${source.name} Copy`;
  }
  if (typeof source.title === "string" && !source.title.endsWith(" Copy")) {
    source.title = `${source.title} Copy`;
  }
  return source;
}
