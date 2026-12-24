import { getSiteUrl } from "../lib/seo";
import { getAdminCredentials } from "./admin-credentials";

export type EnvValidationMode = "local" | "ci" | "preview" | "production";

export type EnvCheckResult = {
  label: string;
  status: "OK" | "MISSING/INVALID" | "OPTIONAL/UNCONFIGURED";
  detail?: string;
};

export type EnvValidationReport = {
  mode: EnvValidationMode;
  checks: EnvCheckResult[];
  errors: number;
};

const CANONICAL_ORIGIN = new URL(getSiteUrl()).origin;
const CANONICAL_HOSTNAME = new URL(CANONICAL_ORIGIN).hostname.toLowerCase();
const LOOPBACK_IPV4_PATTERN = /^127(?:\.\d{1,3}){3}$/;
const PUBLISHABLE_KEY_PATTERN = /^sb_publishable_\S+$/;
const PLACEHOLDER_SECRET_PATTERN = /replace[_ -]?with|change[_ -]?me/i;
const CLOUDINARY_CLOUD_NAME_PATTERN = /^[a-zA-Z0-9_-]+$/;
const STORAGE_BUCKET_PATTERN = /^[a-zA-Z0-9._-]+$/;

export function getCanonicalOrigin(): string {
  return CANONICAL_ORIGIN;
}

export function isLoopbackHostname(hostname: string): boolean {
  const normalized = hostname.trim().toLowerCase().replace(/^\[|\]$/g, "");
  return (
    normalized === "localhost" ||
    normalized.endsWith(".localhost") ||
    normalized === "0.0.0.0" ||
    normalized === "::1" ||
    LOOPBACK_IPV4_PATTERN.test(normalized)
  );
}

function isProductionHostname(hostname: string): boolean {
  const normalized = hostname.trim().toLowerCase();
  return (
    normalized === CANONICAL_HOSTNAME ||
    normalized === `www.${CANONICAL_HOSTNAME}`
  );
}

export function validateOriginUrl(
  raw: string,
  {
    requireHttps,
    disallowLoopback,
  }: {
    requireHttps: boolean;
    disallowLoopback: boolean;
  },
): { ok: true; origin: string } | { ok: false; reason: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, reason: "value is empty" };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, reason: "must be a valid URL" };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { ok: false, reason: "must use http:// or https://" };
  }

  if (parsed.username || parsed.password) {
    return { ok: false, reason: "must not include embedded credentials" };
  }

  if (parsed.pathname !== "/" || parsed.search || parsed.hash) {
    return {
      ok: false,
      reason: "must be an origin without path, query, or fragment",
    };
  }

  if (requireHttps && parsed.protocol !== "https:") {
    return { ok: false, reason: "must use https:// in this environment" };
  }

  if (disallowLoopback && isLoopbackHostname(parsed.hostname)) {
    return {
      ok: false,
      reason: "must not target a loopback address in this environment",
    };
  }

  return { ok: true, origin: parsed.origin };
}

export function validateAuthOrigin(
  raw: string,
  mode: EnvValidationMode,
): { ok: true; origin: string } | { ok: false; reason: string } {
  const isHosted = mode === "production" || mode === "preview";
  const validated = validateOriginUrl(raw, {
    requireHttps: isHosted,
    disallowLoopback: isHosted,
  });
  if (!validated.ok) return validated;

  if (mode === "production" && validated.origin !== CANONICAL_ORIGIN) {
    return {
      ok: false,
      reason: `must resolve to ${CANONICAL_ORIGIN} in production`,
    };
  }

  if (
    mode === "preview" &&
    isProductionHostname(new URL(validated.origin).hostname)
  ) {
    return {
      ok: false,
      reason: "must not target the production origin in preview",
    };
  }

  return validated;
}

export function validatePublishableKey(raw: string | undefined): boolean {
  return Boolean(raw && PUBLISHABLE_KEY_PATTERN.test(raw.trim()));
}

export function resolveRuntimeEnvironmentMode(
  env: Record<string, string | undefined> = process.env,
): "production" | "preview" | "local" {
  if (env.VERCEL_ENV === "production") return "production";
  if (env.VERCEL_ENV === "preview") return "preview";
  return "local";
}

export function resolveEnvValidationMode(
  env: Record<string, string | undefined> = process.env,
  explicitMode?: EnvValidationMode,
): EnvValidationMode {
  if (explicitMode) return explicitMode;
  if (env.VERCEL_ENV === "production") return "production";
  if (env.VERCEL_ENV === "preview") return "preview";
  if (env.E2E_DATABASE === "1" || env.CI === "true") return "ci";
  if (env.NODE_ENV === "production") return "production";
  return "local";
}

function validateDatabaseUrl(
  raw: string | undefined,
  { disallowLoopback }: { disallowLoopback: boolean },
): { ok: true } | { ok: false; reason: string } {
  if (!raw?.trim()) {
    return { ok: false, reason: "missing DATABASE_URL" };
  }
  let parsed: URL;
  try {
    parsed = new URL(raw.trim());
  } catch {
    return { ok: false, reason: "must be a valid PostgreSQL URL" };
  }
  if (parsed.protocol !== "postgres:" && parsed.protocol !== "postgresql:") {
    return { ok: false, reason: "must use postgres:// or postgresql://" };
  }
  if (disallowLoopback && isLoopbackHostname(parsed.hostname)) {
    return {
      ok: false,
      reason: "must not target a loopback address in hosted deployments",
    };
  }
  return { ok: true };
}

export function validateEnvironment(
  env: Record<string, string | undefined> = process.env,
  explicitMode?: EnvValidationMode,
): EnvValidationReport {
  const mode = resolveEnvValidationMode(env, explicitMode);
  const isHosted = mode === "production" || mode === "preview";
  const requireProductionSecrets = mode === "production";
  const checks: EnvCheckResult[] = [];
  let errors = 0;

  function record(
    label: string,
    status: EnvCheckResult["status"],
    detail?: string,
  ) {
    checks.push(detail ? { label, status, detail } : { label, status });
    if (status === "MISSING/INVALID") errors += 1;
  }

  // 1. Database URL (required in all modes; hosted builds reject loopback)
  const dbCheck = validateDatabaseUrl(env.DATABASE_URL, {
    disallowLoopback: isHosted,
  });
  record(
    "PostgreSQL connection configuration",
    dbCheck.ok ? "OK" : "MISSING/INVALID",
    dbCheck.ok ? undefined : dbCheck.reason,
  );

  // 1b. Preview database isolation opt-in (fail closed so preview never accidentally shares production DB)
  if (mode === "preview") {
    const isolated = env.PREVIEW_DATABASE_ISOLATED?.trim() === "1";
    record(
      "Preview database isolation opt-in (PREVIEW_DATABASE_ISOLATED=1)",
      isolated ? "OK" : "MISSING/INVALID",
      isolated
        ? undefined
        : "set PREVIEW_DATABASE_ISOLATED=1 only with a dedicated non-production preview database",
    );
  }

  // 2. Auth.js secret
  const secret = (env.AUTH_SECRET ?? "").trim();
  const secretValid =
    secret.length >= 32 && !PLACEHOLDER_SECRET_PATTERN.test(secret);
  if (!secret && mode === "preview") {
    record("Auth.js secret (at least 32 characters)", "OPTIONAL/UNCONFIGURED");
  } else {
    record(
      "Auth.js secret (at least 32 characters)",
      secretValid ? "OK" : "MISSING/INVALID",
    );
  }

  // 3. Admin CMS credentials
  const hasAnyAdminVar = Boolean(
    env.ADMIN_EMAIL?.trim() ||
      env.ADMIN_PASSWORD_HASH_B64?.trim() ||
      env.ADMIN_PASSWORD_HASH?.trim(),
  );
  const adminOk = getAdminCredentials(env).ok;
  if (!hasAnyAdminVar && (mode === "preview" || mode === "ci")) {
    record(
      "Admin email and bcrypt password configuration",
      "OPTIONAL/UNCONFIGURED",
    );
  } else {
    record(
      "Admin email and bcrypt password configuration",
      adminOk ? "OK" : "MISSING/INVALID",
    );
  }

  // 4. AUTH_URL
  const rawAuthUrl = env.AUTH_URL?.trim();
  const rawAccountSiteUrl = env.ACCOUNT_SITE_URL?.trim();
  const rawSupabaseUrl = (
    env.SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL
  )?.trim();
  const rawPublishableKey = (
    env.SUPABASE_PUBLISHABLE_KEY || env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  )?.trim();
  // SUPABASE_URL alone can be present on preview for Storage. Visitor auth
  // is enabled only when the publishable key is also configured.
  const previewAuthEnabled =
    mode === "preview" &&
    Boolean(rawSupabaseUrl) &&
    Boolean(rawPublishableKey);

  if (!rawAuthUrl) {
    if (mode === "production") {
      record(
        "AUTH_URL",
        "MISSING/INVALID",
        `required in production (must resolve to ${CANONICAL_ORIGIN})`,
      );
    } else {
      record("AUTH_URL (or automatic hosting URL detection)", "OK");
    }
  } else {
    const res = validateAuthOrigin(rawAuthUrl, mode);
    record(
      mode === "production"
        ? "AUTH_URL"
        : "AUTH_URL (or automatic hosting URL detection)",
      res.ok ? "OK" : "MISSING/INVALID",
      res.ok ? undefined : res.reason,
    );
  }

  // 5. ACCOUNT_SITE_URL
  if (!rawAccountSiteUrl) {
    if (previewAuthEnabled && !rawAuthUrl) {
      record(
        "ACCOUNT_SITE_URL",
        "MISSING/INVALID",
        "explicit non-production preview origin is required when preview authentication is enabled",
      );
    } else {
      record(
        "ACCOUNT_SITE_URL (defaults to AUTH_URL)",
        "OK",
      );
    }
  } else {
    const res = validateAuthOrigin(rawAccountSiteUrl, mode);
    record(
      "ACCOUNT_SITE_URL",
      res.ok ? "OK" : "MISSING/INVALID",
      res.ok ? undefined : res.reason,
    );
  }

  // 6. SUPABASE_URL & SUPABASE_PUBLISHABLE_KEY (visitor accounts)
  if (!rawSupabaseUrl) {
    if (requireProductionSecrets || Boolean(rawPublishableKey)) {
      record(
        "SUPABASE_URL",
        "MISSING/INVALID",
        requireProductionSecrets
          ? "required in production for visitor accounts"
          : "required when SUPABASE_PUBLISHABLE_KEY is set",
      );
    } else {
      record("SUPABASE_URL", "OPTIONAL/UNCONFIGURED");
    }
  } else {
    const res = validateOriginUrl(rawSupabaseUrl, {
      requireHttps: isHosted,
      disallowLoopback: isHosted,
    });
    record(
      "SUPABASE_URL",
      res.ok ? "OK" : "MISSING/INVALID",
      res.ok ? undefined : res.reason,
    );
  }

  if (!rawPublishableKey) {
    if (requireProductionSecrets) {
      record(
        "SUPABASE_PUBLISHABLE_KEY",
        "MISSING/INVALID",
        "required in production (expected sb_publishable_ key)",
      );
    } else {
      record("SUPABASE_PUBLISHABLE_KEY", "OPTIONAL/UNCONFIGURED");
    }
  } else {
    const keyValid = validatePublishableKey(rawPublishableKey);
    record(
      "SUPABASE_PUBLISHABLE_KEY",
      keyValid ? "OK" : "MISSING/INVALID",
      keyValid ? undefined : "must start with sb_publishable_",
    );
  }

  // 7. Cloudinary upload configuration (aligned with src/lib/cloudinary.ts)
  const rawCloudName = env.CLOUDINARY_CLOUD_NAME?.trim();
  const rawCloudApiKey = env.CLOUDINARY_API_KEY?.trim();
  const rawCloudApiSecret = env.CLOUDINARY_API_SECRET?.trim();
  const cloudinaryCount = [
    rawCloudName,
    rawCloudApiKey,
    rawCloudApiSecret,
  ].filter(Boolean).length;
  let cloudinaryComplete = false;

  if (cloudinaryCount > 0 && cloudinaryCount < 3) {
    record(
      "Cloudinary upload configuration",
      "MISSING/INVALID",
      "partially configured (all three CLOUDINARY_* variables are required together)",
    );
  } else if (cloudinaryCount === 3) {
    if (!CLOUDINARY_CLOUD_NAME_PATTERN.test(rawCloudName!)) {
      record(
        "Cloudinary upload configuration",
        "MISSING/INVALID",
        "CLOUDINARY_CLOUD_NAME contains unsupported characters",
      );
    } else {
      cloudinaryComplete = true;
      record("Cloudinary upload configuration", "OK");
    }
  } else {
    record("Cloudinary upload configuration", "OPTIONAL/UNCONFIGURED");
  }

  // 8. Supabase Storage upload configuration (aligned with src/server/catalog-image-upload.ts:
  //    requires explicit SUPABASE_URL, not NEXT_PUBLIC_SUPABASE_URL, plus SUPABASE_SERVICE_ROLE_KEY)
  const explicitSupabaseUrl = env.SUPABASE_URL?.trim();
  const rawServiceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const explicitBucket = env.SUPABASE_STORAGE_BUCKET;
  const bucketValid =
    explicitBucket === undefined ||
    (explicitBucket.length > 0 &&
      explicitBucket === explicitBucket.trim() &&
      STORAGE_BUCKET_PATTERN.test(explicitBucket) &&
      !explicitBucket.includes(".."));
  let supabaseStorageComplete = false;

  if (rawServiceRoleKey) {
    const storageUrlCheck = explicitSupabaseUrl
      ? validateOriginUrl(explicitSupabaseUrl, {
          requireHttps: isHosted,
          disallowLoopback: isHosted,
        })
      : {
          ok: false as const,
          reason:
            "requires explicit SUPABASE_URL alongside SUPABASE_SERVICE_ROLE_KEY",
        };
    if (!storageUrlCheck.ok) {
      record(
        "Supabase Storage upload configuration",
        "MISSING/INVALID",
        storageUrlCheck.reason,
      );
    } else if (!bucketValid) {
      record(
        "Supabase Storage upload configuration",
        "MISSING/INVALID",
        "SUPABASE_STORAGE_BUCKET must be a valid non-empty bucket name",
      );
    } else {
      supabaseStorageComplete = true;
      record("Supabase Storage upload configuration", "OK");
    }
  } else if (explicitBucket && !bucketValid) {
    record(
      "Supabase Storage upload configuration",
      "MISSING/INVALID",
      "SUPABASE_STORAGE_BUCKET must be a valid bucket name",
    );
  } else {
    record("Supabase Storage upload configuration", "OPTIONAL/UNCONFIGURED");
  }

  // 9. Overall catalog image upload storage availability
  const hasCompleteUploadProvider =
    cloudinaryComplete || supabaseStorageComplete;
  if (requireProductionSecrets && !hasCompleteUploadProvider) {
    record(
      "Catalog image upload storage",
      "MISSING/INVALID",
      "at least one complete upload provider (Cloudinary or Supabase Storage) is required in production",
    );
  } else {
    record(
      "Catalog image upload storage",
      hasCompleteUploadProvider ? "OK" : "OPTIONAL/UNCONFIGURED",
    );
  }

  return { mode, checks, errors };
}
