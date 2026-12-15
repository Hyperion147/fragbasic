import {
  getCanonicalOrigin,
  resolveRuntimeEnvironmentMode,
  validateAuthOrigin,
  validateOriginUrl,
  validatePublishableKey,
} from "@/server/env-validation";

export function resolveAccountOrigin(
  env: Record<string, string | undefined> = process.env,
): string | null {
  const mode = resolveRuntimeEnvironmentMode(env);
  const rawAuthUrl = env.AUTH_URL?.trim();
  const rawAccountSiteUrl = env.ACCOUNT_SITE_URL?.trim();

  if (mode === "production") {
    if (!rawAuthUrl) return null;
    const authCheck = validateAuthOrigin(rawAuthUrl, "production");
    if (!authCheck.ok) return null;
    if (rawAccountSiteUrl) {
      const accountCheck = validateAuthOrigin(rawAccountSiteUrl, "production");
      if (!accountCheck.ok) return null;
      return accountCheck.origin;
    }
    return authCheck.origin;
  }

  if (mode === "preview") {
    // Preview never falls back implicitly to the production origin.
    if (rawAuthUrl && !validateAuthOrigin(rawAuthUrl, "preview").ok) {
      return null;
    }
    if (rawAccountSiteUrl) {
      const accountCheck = validateAuthOrigin(rawAccountSiteUrl, "preview");
      return accountCheck.ok ? accountCheck.origin : null;
    }
    if (rawAuthUrl) {
      const authCheck = validateAuthOrigin(rawAuthUrl, "preview");
      return authCheck.ok ? authCheck.origin : null;
    }
    return null;
  }

  // Local development and disposable CI preserve existing fallback behavior.
  const raw = rawAccountSiteUrl || rawAuthUrl;
  if (!raw) return getCanonicalOrigin();
  const validated = validateAuthOrigin(raw, "local");
  return validated.ok ? validated.origin : null;
}

export function getAccountConfig(
  env: Record<string, string | undefined> = process.env,
) {
  const rawUrl = (env.SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL)?.trim();
  const rawKey = (
    env.SUPABASE_PUBLISHABLE_KEY || env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  )?.trim();

  if (!rawUrl || !validatePublishableKey(rawKey)) return null;

  const mode = resolveRuntimeEnvironmentMode(env);
  const isHosted = mode === "production" || mode === "preview";
  const validatedUrl = validateOriginUrl(rawUrl, {
    requireHttps: isHosted,
    disallowLoopback: isHosted,
  });
  if (!validatedUrl.ok) return null;

  const origin = resolveAccountOrigin(env);
  if (!origin) return null;

  return { url: validatedUrl.origin, key: rawKey!, origin };
}

export function accountOrigin(
  env: Record<string, string | undefined> = process.env,
): string | null {
  return resolveAccountOrigin(env);
}
