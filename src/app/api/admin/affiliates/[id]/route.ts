import { jsonError, jsonOk, zodError } from "@/server/api";
import { requireAdmin } from "@/server/auth";
import { affiliateOfferPatchSchema } from "@/schemas/affiliate";
import { findAffiliateCatalogProduct } from "@/server/affiliates/products";
import {
  deleteAffiliateOffer,
  getAffiliateOfferById,
  updateAffiliateOffer,
} from "@/server/affiliates/repo";
import { decorateOfferWithStoreSettings } from "@/server/affiliates/decorate";
import { revalidateAffiliateSurfaces } from "@/server/affiliates/revalidate";
import { isAffiliateOfferId, safeAffiliateUrl } from "@/lib/affiliates/urls";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: Ctx) {
  if (!(await requireAdmin())) return jsonError("Unauthorized", 401);
  const id = (await context.params).id;
  if (!isAffiliateOfferId(id)) return jsonError("Not found", 404);
  const existing = await getAffiliateOfferById(id);
  if (!existing) return jsonError("Not found", 404);

  const parsed = affiliateOfferPatchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return zodError(parsed.error);

  const productType = parsed.data.productType ?? existing.productType;
  const productSlug = parsed.data.productSlug ?? existing.productSlug;
  if (parsed.data.productType || parsed.data.productSlug) {
    const product = await findAffiliateCatalogProduct(productType, productSlug);
    if (!product) return jsonError("No catalog product matches that type and slug.", 400);
  }

  const storeName = parsed.data.storeName ?? existing.storeName;
  let affiliateUrl = existing.affiliateUrl;
  if (parsed.data.affiliateUrl) {
    const safeUrl = safeAffiliateUrl(parsed.data.affiliateUrl);
    if (!safeUrl) return jsonError("Use an https:// URL without credentials.", 400);
    affiliateUrl = safeUrl;
  }

  let couponCode =
    parsed.data.couponCode === undefined ? existing.couponCode : parsed.data.couponCode || null;
  if (
    parsed.data.affiliateUrl !== undefined ||
    parsed.data.storeName !== undefined ||
    parsed.data.couponCode !== undefined
  ) {
    const decorated = await decorateOfferWithStoreSettings({
      storeName,
      affiliateUrl,
      couponCode,
    });
    affiliateUrl = decorated.affiliateUrl;
    couponCode = decorated.couponCode;
  }

  const offer = await updateAffiliateOffer(id, {
    productType,
    productSlug,
    region: parsed.data.region ?? existing.region,
    storeName,
    affiliateUrl,
    couponCode,
    priceAmount:
      parsed.data.priceAmount === undefined ? existing.priceAmount : parsed.data.priceAmount,
    currency: parsed.data.currency === undefined ? existing.currency : parsed.data.currency || null,
    priority: parsed.data.priority ?? existing.priority,
    isActive: parsed.data.isActive ?? existing.isActive,
  });
  revalidateAffiliateSurfaces();
  return jsonOk({ offer });
}

export async function DELETE(_request: Request, context: Ctx) {
  if (!(await requireAdmin())) return jsonError("Unauthorized", 401);
  const id = (await context.params).id;
  if (!isAffiliateOfferId(id)) return jsonError("Not found", 404);
  const offer = await deleteAffiliateOffer(id);
  if (!offer) return jsonError("Not found", 404);
  revalidateAffiliateSurfaces();
  return jsonOk({ ok: true, id });
}
