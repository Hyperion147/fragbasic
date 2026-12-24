import { jsonError, jsonOk, zodError } from "@/server/api";
import { requireAdmin } from "@/server/auth";
import { affiliateOfferWriteSchema } from "@/schemas/affiliate";
import { findAffiliateCatalogProduct } from "@/server/affiliates/products";
import {
  clickCountsByOffer,
  insertAffiliateOffer,
  listAffiliateOffers,
} from "@/server/affiliates/repo";
import { revalidateAffiliateSurfaces } from "@/server/affiliates/revalidate";
import { decorateOfferWithStoreSettings } from "@/server/affiliates/decorate";
import { safeAffiliateUrl } from "@/lib/affiliates/urls";

export async function GET() {
  if (!(await requireAdmin())) return jsonError("Unauthorized", 401);
  const [offers, clicks] = await Promise.all([listAffiliateOffers(), clickCountsByOffer()]);
  return jsonOk({
    offers: offers.map((offer) => ({
      ...offer,
      priceAmount: offer.priceAmount == null ? null : Number(offer.priceAmount),
      clickCount: clicks.get(offer.id) ?? 0,
    })),
  });
}

export async function POST(request: Request) {
  if (!(await requireAdmin())) return jsonError("Unauthorized", 401);
  const parsed = affiliateOfferWriteSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return zodError(parsed.error);
  const affiliateUrl = safeAffiliateUrl(parsed.data.affiliateUrl);
  if (!affiliateUrl) return jsonError("Use an https:// URL without credentials.", 400);
  const product = await findAffiliateCatalogProduct(parsed.data.productType, parsed.data.productSlug);
  if (!product) return jsonError("No catalog product matches that type and slug.", 400);

  const decorated = await decorateOfferWithStoreSettings({
    storeName: parsed.data.storeName,
    affiliateUrl,
    couponCode: parsed.data.couponCode || null,
  });
  const offer = await insertAffiliateOffer({
    productType: parsed.data.productType,
    productSlug: parsed.data.productSlug,
    region: parsed.data.region,
    storeName: parsed.data.storeName,
    affiliateUrl: decorated.affiliateUrl,
    couponCode: decorated.couponCode,
    priceAmount: parsed.data.priceAmount ?? null,
    currency: parsed.data.currency || null,
    priority: parsed.data.priority ?? 100,
    isActive: parsed.data.isActive ?? true,
  });
  revalidateAffiliateSurfaces();
  return jsonOk({ offer }, 201);
}
