import { getAffiliateStorePreset } from "@/lib/affiliates/stores";
import { applyAffiliateQueryParam } from "@/lib/affiliates/urls";
import { getStoreSettings } from "@/server/affiliates/repo";

export async function decorateOfferWithStoreSettings(input: {
  storeName: string;
  affiliateUrl: string;
  couponCode: string | null;
}) {
  const settings = await getStoreSettings(input.storeName);
  const preset = getAffiliateStorePreset(input.storeName);
  const paramName = settings?.affiliateParamName || preset?.affiliateParamName;
  const paramValue = settings?.affiliateParamValue;
  const taggedUrl =
    paramName && paramValue
      ? (applyAffiliateQueryParam(input.affiliateUrl, paramName, paramValue) ?? input.affiliateUrl)
      : input.affiliateUrl;

  return {
    affiliateUrl: taggedUrl,
    couponCode: input.couponCode || settings?.defaultCouponCode || null,
  };
}
