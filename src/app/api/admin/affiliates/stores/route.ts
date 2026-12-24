import { jsonError, jsonOk, zodError } from "@/server/api";
import { requireAdmin } from "@/server/auth";
import { affiliateStoreSettingsWriteSchema } from "@/schemas/affiliate";
import { AFFILIATE_STORE_PRESETS, getAffiliateStorePreset } from "@/lib/affiliates/stores";
import { listStoreSettings, upsertStoreSettings } from "@/server/affiliates/repo";

export async function GET() {
  if (!(await requireAdmin())) return jsonError("Unauthorized", 401);
  const saved = await listStoreSettings();
  const savedByName = new Map(saved.map((row) => [row.storeName, row]));
  const stores = AFFILIATE_STORE_PRESETS.map((preset) => {
    const current = savedByName.get(preset.storeName);
    return {
      storeName: preset.storeName,
      region: current?.region ?? preset.region,
      currency: current?.currency ?? preset.currency,
      affiliateParamName: current?.affiliateParamName ?? preset.affiliateParamName,
      affiliateParamValue: current?.affiliateParamValue ?? null,
      defaultCouponCode: current?.defaultCouponCode ?? null,
    };
  });
  for (const row of saved) {
    if (!getAffiliateStorePreset(row.storeName)) {
      stores.push({
        storeName: row.storeName,
        region: row.region,
        currency: row.currency,
        affiliateParamName: row.affiliateParamName ?? "ref",
        affiliateParamValue: row.affiliateParamValue,
        defaultCouponCode: row.defaultCouponCode,
      });
    }
  }
  return jsonOk({ stores });
}

export async function PUT(request: Request) {
  if (!(await requireAdmin())) return jsonError("Unauthorized", 401);
  const parsed = affiliateStoreSettingsWriteSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return zodError(parsed.error);
  const store = await upsertStoreSettings({
    storeName: parsed.data.storeName,
    region: parsed.data.region,
    currency: parsed.data.currency,
    affiliateParamName: parsed.data.affiliateParamName || null,
    affiliateParamValue: parsed.data.affiliateParamValue || null,
    defaultCouponCode: parsed.data.defaultCouponCode || null,
  });
  return jsonOk({ store });
}
