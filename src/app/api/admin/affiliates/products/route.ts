import { jsonError, jsonOk } from "@/server/api";
import { requireAdmin } from "@/server/auth";
import { AFFILIATE_PRODUCT_TYPES, type AffiliateProductType } from "@/lib/affiliates/types";
import { listAffiliateCatalogProducts } from "@/server/affiliates/products";

export async function GET(request: Request) {
  if (!(await requireAdmin())) return jsonError("Unauthorized", 401);
  const url = new URL(request.url);
  const typeParam = url.searchParams.get("type");
  const productType = AFFILIATE_PRODUCT_TYPES.includes(typeParam as AffiliateProductType)
    ? (typeParam as AffiliateProductType)
    : undefined;
  const query = url.searchParams.get("q")?.trim().toLowerCase() ?? "";
  const products = (await listAffiliateCatalogProducts(productType)).filter((product) => {
    if (!query) return true;
    return product.slug.includes(query) || product.name.toLowerCase().includes(query);
  });
  return jsonOk({ products: products.slice(0, 50) });
}
