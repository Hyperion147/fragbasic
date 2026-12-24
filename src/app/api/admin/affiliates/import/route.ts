import { jsonError, jsonOk, zodError } from "@/server/api";
import { requireAdmin } from "@/server/auth";
import { affiliateBulkImportSchema } from "@/schemas/affiliate";
import { parseAffiliateOfferCsv } from "@/lib/affiliates/csv";
import { findAffiliateCatalogProduct } from "@/server/affiliates/products";
import { decorateOfferWithStoreSettings } from "@/server/affiliates/decorate";
import { insertAffiliateOffer } from "@/server/affiliates/repo";
import { revalidateAffiliateSurfaces } from "@/server/affiliates/revalidate";

export async function POST(request: Request) {
  if (!(await requireAdmin())) return jsonError("Unauthorized", 401);
  const parsed = affiliateBulkImportSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return zodError(parsed.error);

  const { offers, errors } = parseAffiliateOfferCsv(parsed.data.csv);
  if (errors.length > 0) return jsonError("CSV import failed", 400, errors);

  const created = [];
  for (const [index, offer] of offers.entries()) {
    const product = await findAffiliateCatalogProduct(offer.productType, offer.productSlug);
    if (!product) {
      return jsonError(`Row ${index + 1}: no catalog product matches ${offer.productType}/${offer.productSlug}.`, 400);
    }
    const decorated = await decorateOfferWithStoreSettings({
      storeName: offer.storeName,
      affiliateUrl: offer.affiliateUrl,
      couponCode: offer.couponCode,
    });
    created.push(
      await insertAffiliateOffer({
        productType: offer.productType,
        productSlug: offer.productSlug,
        region: offer.region,
        storeName: offer.storeName,
        affiliateUrl: decorated.affiliateUrl,
        couponCode: decorated.couponCode,
        priceAmount: offer.priceAmount,
        currency: offer.currency,
        priority: offer.priority,
        isActive: offer.isActive,
      }),
    );
  }
  revalidateAffiliateSurfaces();
  return jsonOk({ imported: created.length, offers: created }, 201);
}
