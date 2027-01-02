import { getGlasspadBySlug } from "@/server/glasspads/repo";
import { getIemBySlug } from "@/server/iems/repo";
import { getMousepadBySlug } from "@/server/mousepads/repo";
import { getMouseSkateBySlug } from "@/server/accessories/repo";
import type { AffiliateProductType } from "@/lib/affiliates/types";

export async function findAffiliateCatalogProduct(
  productType: AffiliateProductType,
  productSlug: string,
) {
  if (productType === "iem") {
    const iem = await getIemBySlug(productSlug);
    return iem ? { slug: iem.slug, name: `${iem.brand} ${iem.name}`, status: iem.status } : null;
  }
  if (productType === "skate") {
    const skate = await getMouseSkateBySlug(productSlug);
    return skate ? { slug: skate.slug, name: `${skate.brand} ${skate.name}`, status: skate.status } : null;
  }
  if (productType === "glasspad") {
    const glasspad = await getGlasspadBySlug(productSlug);
    return glasspad
      ? { slug: glasspad.slug, name: `${glasspad.brand} ${glasspad.name}`, status: glasspad.status }
      : null;
  }
  const pad = await getMousepadBySlug(productSlug);
  return pad ? { slug: pad.slug, name: `${pad.brand} ${pad.name}`, status: pad.status } : null;
}

export async function listAffiliateCatalogProducts(productType?: AffiliateProductType) {
  const { listIems } = await import("@/server/iems/repo");
  const { listMousepads } = await import("@/server/mousepads/repo");
  const { listGlasspads } = await import("@/server/glasspads/repo");
  const { listMouseSkates } = await import("@/server/accessories/repo");

  const products: Array<{ productType: AffiliateProductType; slug: string; name: string; status: string }> = [];
  if (!productType || productType === "iem") {
    for (const row of await listIems()) {
      products.push({ productType: "iem", slug: row.slug, name: `${row.brand} ${row.name}`, status: row.status });
    }
  }
  if (!productType || productType === "mousepad") {
    for (const row of await listMousepads()) {
      products.push({ productType: "mousepad", slug: row.slug, name: `${row.brand} ${row.name}`, status: row.status });
    }
  }
  if (!productType || productType === "glasspad") {
    for (const row of await listGlasspads()) {
      products.push({ productType: "glasspad", slug: row.slug, name: `${row.brand} ${row.name}`, status: row.status });
    }
  }
  if (!productType || productType === "skate") {
    for (const row of await listMouseSkates()) {
      products.push({ productType: "skate", slug: row.slug, name: `${row.brand} ${row.name}`, status: row.status });
    }
  }
  return products;
}
