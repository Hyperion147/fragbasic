import { jsonError, jsonOk, zodError } from "@/server/api";
import { requireAdmin } from "@/server/auth";
import { affiliateApplyTagSchema } from "@/schemas/affiliate";
import { applyAffiliateQueryParam } from "@/lib/affiliates/urls";
import { getAffiliateStorePreset } from "@/lib/affiliates/stores";
import {
  getStoreSettings,
  listOffersByStore,
  updateAffiliateOffer,
} from "@/server/affiliates/repo";
import { revalidateAffiliateSurfaces } from "@/server/affiliates/revalidate";

export async function POST(request: Request) {
  if (!(await requireAdmin())) return jsonError("Unauthorized", 401);
  const parsed = affiliateApplyTagSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return zodError(parsed.error);

  const settings = await getStoreSettings(parsed.data.storeName);
  const preset = getAffiliateStorePreset(parsed.data.storeName);
  const paramName = settings?.affiliateParamName || preset?.affiliateParamName;
  const paramValue = settings?.affiliateParamValue;
  if (!paramName || !paramValue) {
    return jsonError("Save an affiliate tag or query parameter for this store first.", 400);
  }

  const offers = await listOffersByStore(parsed.data.storeName);
  let updated = 0;
  for (const offer of offers) {
    const nextUrl = applyAffiliateQueryParam(offer.affiliateUrl, paramName, paramValue);
    if (!nextUrl || nextUrl === offer.affiliateUrl) continue;
    await updateAffiliateOffer(offer.id, {
      affiliateUrl: nextUrl,
      couponCode: offer.couponCode ?? settings?.defaultCouponCode ?? null,
    });
    updated += 1;
  }
  revalidateAffiliateSurfaces();
  return jsonOk({ updated, storeName: parsed.data.storeName });
}
