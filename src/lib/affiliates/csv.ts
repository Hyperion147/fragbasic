import { AFFILIATE_PRODUCT_TYPES, AFFILIATE_REGIONS, type AffiliateProductType, type AffiliateRegion } from "./types";
import { safeAffiliateUrl } from "./urls";

export type AffiliateCsvOffer = {
  productType: AffiliateProductType;
  productSlug: string;
  region: AffiliateRegion;
  storeName: string;
  affiliateUrl: string;
  couponCode: string | null;
  priceAmount: number | null;
  currency: string | null;
  priority: number;
  isActive: boolean;
};

const HEADER_ALIASES: Record<string, keyof AffiliateCsvOffer | "skip"> = {
  producttype: "productType",
  product_type: "productType",
  type: "productType",
  productslug: "productSlug",
  product_slug: "productSlug",
  slug: "productSlug",
  region: "region",
  storename: "storeName",
  store_name: "storeName",
  store: "storeName",
  affiliateurl: "affiliateUrl",
  affiliate_url: "affiliateUrl",
  url: "affiliateUrl",
  couponcode: "couponCode",
  coupon_code: "couponCode",
  coupon: "couponCode",
  priceamount: "priceAmount",
  price_amount: "priceAmount",
  price: "priceAmount",
  currency: "currency",
  priority: "priority",
  isactive: "isActive",
  is_active: "isActive",
  active: "isActive",
};

function splitCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = "";
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (quoted) {
      if (char === '"' && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        current += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === ",") {
      cells.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }
  cells.push(current.trim());
  return cells;
}

function parseBoolean(value: string, fallback: boolean) {
  if (!value) return fallback;
  const normalized = value.trim().toLowerCase();
  if (["1", "true", "yes", "y", "active"].includes(normalized)) return true;
  if (["0", "false", "no", "n", "inactive"].includes(normalized)) return false;
  return fallback;
}

export function parseAffiliateOfferCsv(input: string): {
  offers: AffiliateCsvOffer[];
  errors: string[];
} {
  const lines = input
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines.length === 0) return { offers: [], errors: ["Paste at least one CSV row."] };

  const firstCells = splitCsvLine(lines[0]).map((cell) => cell.toLowerCase().replace(/\s+/g, ""));
  const hasHeader = firstCells.some((cell) =>
    ["producttype", "product_type", "affiliateurl", "affiliate_url", "productslug", "product_slug"].includes(cell),
  );
  const headers = hasHeader
    ? firstCells.map((cell) => HEADER_ALIASES[cell] ?? "skip")
    : ([
        "productType",
        "productSlug",
        "region",
        "storeName",
        "affiliateUrl",
        "couponCode",
        "priceAmount",
        "currency",
        "priority",
        "isActive",
      ] as const);
  const rows = hasHeader ? lines.slice(1) : lines;
  const offers: AffiliateCsvOffer[] = [];
  const errors: string[] = [];

  rows.forEach((line, index) => {
    const cells = splitCsvLine(line);
    const record: Record<string, string> = {};
    headers.forEach((header, cellIndex) => {
      if (header !== "skip") record[header] = cells[cellIndex] ?? "";
    });
    const rowNumber = index + (hasHeader ? 2 : 1);
    const productType = record.productType?.trim().toLowerCase();
    const region = record.region?.trim().toUpperCase();
    const affiliateUrl = safeAffiliateUrl(record.affiliateUrl ?? "");
    if (!AFFILIATE_PRODUCT_TYPES.includes(productType as AffiliateProductType)) {
      errors.push(`Row ${rowNumber}: productType must be iem, mousepad, glasspad, or skate.`);
      return;
    }
    if (!record.productSlug?.trim()) {
      errors.push(`Row ${rowNumber}: productSlug is required.`);
      return;
    }
    if (!AFFILIATE_REGIONS.includes(region as AffiliateRegion)) {
      errors.push(`Row ${rowNumber}: region must be IN, US, UK, EU, CA, or GLOBAL.`);
      return;
    }
    if (!record.storeName?.trim()) {
      errors.push(`Row ${rowNumber}: storeName is required.`);
      return;
    }
    if (!affiliateUrl) {
      errors.push(`Row ${rowNumber}: affiliateUrl must be an https:// URL.`);
      return;
    }
    const priceRaw = record.priceAmount?.trim();
    const priceAmount = priceRaw ? Number(priceRaw) : null;
    if (priceRaw && (!Number.isFinite(priceAmount) || (priceAmount ?? 0) < 0)) {
      errors.push(`Row ${rowNumber}: priceAmount must be a non-negative number.`);
      return;
    }
    const currency = record.currency?.trim().toUpperCase() || null;
    if (currency && !/^[A-Z]{3}$/.test(currency)) {
      errors.push(`Row ${rowNumber}: currency must be a 3-letter code.`);
      return;
    }
    const priorityRaw = record.priority?.trim();
    const priority = priorityRaw ? Number(priorityRaw) : 100;
    if (!Number.isInteger(priority)) {
      errors.push(`Row ${rowNumber}: priority must be an integer.`);
      return;
    }
    offers.push({
      productType: productType as AffiliateProductType,
      productSlug: record.productSlug.trim(),
      region: region as AffiliateRegion,
      storeName: record.storeName.trim(),
      affiliateUrl,
      couponCode: record.couponCode?.trim() || null,
      priceAmount,
      currency,
      priority,
      isActive: parseBoolean(record.isActive ?? "", true),
    });
  });

  return { offers, errors };
}
