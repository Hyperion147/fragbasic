import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GET as confirmAccountGet } from "@/app/account/confirm/route";
import { getSiteUrl } from "@/lib/seo";
import {
  accountOrigin,
  getAccountConfig,
  resolveAccountOrigin,
} from "@/server/account/config";
import {
  isLoopbackHostname,
  resolveEnvValidationMode,
  validateEnvironment,
  validateOriginUrl,
} from "@/server/env-validation";

const VALID_BCRYPT_B64 = Buffer.from(
  "$2b$12$abcdefghijklmnopqrstuuABCDEFGHIJKLMNOPQRSTUVWXYZ01234",
).toString("base64");

const CANONICAL_ORIGIN = getSiteUrl();

const VALID_PROD_ENV: Record<string, string> = {
  VERCEL: "1",
  VERCEL_ENV: "production",
  DATABASE_URL: "postgresql://postgres:secret@db.example.com:5432/postgres",
  AUTH_SECRET: "a-very-strong-production-secret-at-least-32-chars",
  ADMIN_EMAIL: "admin@fragbasic.fun",
  ADMIN_PASSWORD_HASH_B64: VALID_BCRYPT_B64,
  AUTH_URL: CANONICAL_ORIGIN,
  ACCOUNT_SITE_URL: CANONICAL_ORIGIN,
  SUPABASE_URL: "https://project-ref.supabase.co",
  SUPABASE_PUBLISHABLE_KEY: "sb_publishable_live_key_value",
  CLOUDINARY_CLOUD_NAME: "fragbasic",
  CLOUDINARY_API_KEY: "123456",
  CLOUDINARY_API_SECRET: "cloudinary-secret-value",
};

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("env-validation: production origin enforcement", () => {
  it("detects loopback hostnames", () => {
    for (const host of [
      "localhost",
      "LOCALHOST",
      "sub.localhost",
      "127.0.0.1",
      "127.0.1.1",
      "0.0.0.0",
      "::1",
      "[::1]",
    ]) {
      expect(isLoopbackHostname(host), host).toBe(true);
    }
    for (const host of ["fragbasic.fun", "project.supabase.co", "10.0.0.1"]) {
      expect(isLoopbackHostname(host), host).toBe(false);
    }
  });

  it("validates origin URLs and rejects malformed, credentialed, subpath, or disallowed loopback URLs", () => {
    expect(
      validateOriginUrl(CANONICAL_ORIGIN, {
        requireHttps: true,
        disallowLoopback: true,
      }),
    ).toEqual({ ok: true, origin: CANONICAL_ORIGIN });

    expect(
      validateOriginUrl("http://localhost:3000", {
        requireHttps: false,
        disallowLoopback: false,
      }),
    ).toEqual({ ok: true, origin: "http://localhost:3000" });

    for (const bad of [
      "not-a-url",
      "ftp://fragbasic.fun",
      "https://user:pass@fragbasic.fun",
      "https://fragbasic.fun/account",
      "https://fragbasic.fun/?foo=1",
      "http://fragbasic.fun",
      "https://localhost:3000",
      "https://127.0.0.1:3000",
      "https://[::1]:3000",
    ]) {
      expect(
        validateOriginUrl(bad, {
          requireHttps: true,
          disallowLoopback: true,
        }).ok,
        bad,
      ).toBe(false);
    }
  });

  it("passes complete valid production configuration", () => {
    const report = validateEnvironment(VALID_PROD_ENV);
    expect(report.mode).toBe("production");
    expect(report.errors).toBe(0);
  });

  it("rejects unrelated, lookalike, loopback, HTTP, and malformed AUTH_URL and ACCOUNT_SITE_URL in production at deployment time and runtime", () => {
    const invalidProdOrigins = [
      "https://example.com",
      "https://fragbasic.fun.evil.com",
      "https://notfragbasic.fun",
      "https://www.fragbasic.fun",
      "https://fragbasic-git-preview.vercel.app",
      "http://fragbasic.fun",
      "http://localhost:3000",
      "https://localhost:3000",
      "http://127.0.0.1:3100",
      "https://[::1]:3000",
      "not-a-valid-url",
      "https://user:pass@fragbasic.fun",
      "https://fragbasic.fun/account",
    ];

    for (const candidate of invalidProdOrigins) {
      const badAuth = { ...VALID_PROD_ENV, AUTH_URL: candidate };
      expect(validateEnvironment(badAuth).errors, `deploy AUTH_URL=${candidate}`).toBeGreaterThan(0);
      expect(resolveAccountOrigin(badAuth), `runtime AUTH_URL=${candidate}`).toBeNull();
      expect(getAccountConfig(badAuth), `runtime config AUTH_URL=${candidate}`).toBeNull();

      const badAccountSite = { ...VALID_PROD_ENV, ACCOUNT_SITE_URL: candidate };
      expect(
        validateEnvironment(badAccountSite).errors,
        `deploy ACCOUNT_SITE_URL=${candidate}`,
      ).toBeGreaterThan(0);
      expect(
        resolveAccountOrigin(badAccountSite),
        `runtime ACCOUNT_SITE_URL=${candidate}`,
      ).toBeNull();
      expect(
        getAccountConfig(badAccountSite),
        `runtime config ACCOUNT_SITE_URL=${candidate}`,
      ).toBeNull();
    }
  });

  it("requires production AUTH_URL to resolve to canonical origin and fails closed if missing", () => {
    const missingAuthUrl = { ...VALID_PROD_ENV, AUTH_URL: "" };
    expect(validateEnvironment(missingAuthUrl).errors).toBeGreaterThan(0);
    expect(resolveAccountOrigin(missingAuthUrl)).toBeNull();
    expect(getAccountConfig(missingAuthUrl)).toBeNull();

    // ACCOUNT_SITE_URL may be omitted when AUTH_URL is canonical, resolving to canonical origin.
    const inheritedAccountSite = { ...VALID_PROD_ENV, ACCOUNT_SITE_URL: "" };
    expect(validateEnvironment(inheritedAccountSite).errors).toBe(0);
    expect(resolveAccountOrigin(inheritedAccountSite)).toBe(CANONICAL_ORIGIN);
    expect(getAccountConfig(inheritedAccountSite)?.origin).toBe(CANONICAL_ORIGIN);
  });

  it("never leaks secrets or raw invalid URLs in validation output", () => {
    const secretMarker = "SUPER_SECRET_DO_NOT_LEAK_999";
    const report = validateEnvironment({
      ...VALID_PROD_ENV,
      AUTH_URL: "http://localhost:3000",
      ACCOUNT_SITE_URL: `https://user:${secretMarker}@127.0.0.1:3000`,
      SUPABASE_URL: "http://127.0.0.1:54321",
      SUPABASE_PUBLISHABLE_KEY: `anon_${secretMarker}`,
      CLOUDINARY_API_SECRET: "",
    });

    expect(report.mode).toBe("production");
    expect(report.errors).toBeGreaterThan(0);
    const serialized = JSON.stringify(report);
    expect(serialized).not.toContain(secretMarker);
    expect(serialized).not.toContain("localhost:3000");
    expect(serialized).not.toContain("127.0.0.1");
    expect(serialized).not.toContain(VALID_PROD_ENV.DATABASE_URL);
    expect(serialized).not.toContain(VALID_PROD_ENV.AUTH_SECRET);
  });

  it("requires SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY in production", () => {
    const report = validateEnvironment({
      ...VALID_PROD_ENV,
      SUPABASE_URL: "",
      SUPABASE_PUBLISHABLE_KEY: "",
    });
    expect(report.errors).toBe(2);
    expect(
      report.checks
        .filter((c) => c.status === "MISSING/INVALID")
        .map((c) => c.label),
    ).toEqual(["SUPABASE_URL", "SUPABASE_PUBLISHABLE_KEY"]);
  });
});

describe("env-validation: preview isolation", () => {
  const ISOLATED_PREVIEW_ENV: Record<string, string> = {
    VERCEL: "1",
    VERCEL_ENV: "preview",
    PREVIEW_DATABASE_ISOLATED: "1",
    DATABASE_URL: "postgresql://preview:pw@preview-db.example.com:5432/fragbasic_preview",
  };

  it("fails closed in preview when database isolation opt-in or database URL is missing", () => {
    expect(
      validateEnvironment({
        VERCEL: "1",
        VERCEL_ENV: "preview",
        DATABASE_URL: "postgresql://u:p@db.example.com:5432/postgres",
      }).errors,
    ).toBeGreaterThan(0);

    expect(
      validateEnvironment({
        VERCEL: "1",
        VERCEL_ENV: "preview",
        PREVIEW_DATABASE_ISOLATED: "1",
      }).errors,
    ).toBeGreaterThan(0);

    // Rejects loopback DATABASE_URL in hosted preview builds
    expect(
      validateEnvironment({
        ...ISOLATED_PREVIEW_ENV,
        DATABASE_URL: "postgresql://u:p@127.0.0.1:5432/fragbasic_preview",
      }).errors,
    ).toBeGreaterThan(0);

    // Passes when isolated preview DB opt-in is set and preview auth is disabled
    expect(validateEnvironment(ISOLATED_PREVIEW_ENV).errors).toBe(0);

    // Preview Storage can keep SUPABASE_URL without enabling visitor auth.
    expect(
      validateEnvironment({
        ...ISOLATED_PREVIEW_ENV,
        SUPABASE_URL: "https://preview-proj.supabase.co",
      }).errors,
    ).toBe(0);
  });

  it("removes implicit production-origin fallback from preview authentication and requires explicit non-production preview origin when auth is enabled", () => {
    // Preview with no origin configured: resolveAccountOrigin MUST NOT fall back to production!
    expect(resolveAccountOrigin(ISOLATED_PREVIEW_ENV)).toBeNull();
    expect(accountOrigin(ISOLATED_PREVIEW_ENV)).toBeNull();

    // Preview with Supabase auth enabled but NO explicit preview origin: fail closed!
    const previewAuthNoOrigin = {
      ...ISOLATED_PREVIEW_ENV,
      SUPABASE_URL: "https://preview-proj.supabase.co",
      SUPABASE_PUBLISHABLE_KEY: "sb_publishable_preview_key",
    };
    expect(validateEnvironment(previewAuthNoOrigin).errors).toBeGreaterThan(0);
    expect(resolveAccountOrigin(previewAuthNoOrigin)).toBeNull();
    expect(getAccountConfig(previewAuthNoOrigin)).toBeNull();

    // Preview pointing at production origin MUST be rejected at deploy time and runtime!
    for (const prodOrigin of [CANONICAL_ORIGIN, "https://www.fragbasic.fun"]) {
      const previewPointingToProd = {
        ...previewAuthNoOrigin,
        ACCOUNT_SITE_URL: prodOrigin,
      };
      expect(
        validateEnvironment(previewPointingToProd).errors,
        `preview ACCOUNT_SITE_URL=${prodOrigin}`,
      ).toBeGreaterThan(0);
      expect(resolveAccountOrigin(previewPointingToProd)).toBeNull();
      expect(getAccountConfig(previewPointingToProd)).toBeNull();

      const previewAuthUrlProd = {
        ...ISOLATED_PREVIEW_ENV,
        AUTH_URL: prodOrigin,
      };
      expect(
        validateEnvironment(previewAuthUrlProd).errors,
        `preview AUTH_URL=${prodOrigin}`,
      ).toBeGreaterThan(0);
    }

    // Preview with explicit valid non-production HTTPS origin passes!
    const validPreviewAuth = {
      ...previewAuthNoOrigin,
      ACCOUNT_SITE_URL: "https://fragbasic-pr-36.vercel.app",
    };
    expect(validateEnvironment(validPreviewAuth).errors).toBe(0);
    expect(resolveAccountOrigin(validPreviewAuth)).toBe(
      "https://fragbasic-pr-36.vercel.app",
    );
    expect(getAccountConfig(validPreviewAuth)).toEqual({
      url: "https://preview-proj.supabase.co",
      key: "sb_publishable_preview_key",
      origin: "https://fragbasic-pr-36.vercel.app",
    });
  });

  it("prevents /account/confirm from redirecting preview users to production when preview auth is disabled or misconfigured", async () => {
    vi.stubEnv("VERCEL_ENV", "preview");
    vi.stubEnv("ACCOUNT_SITE_URL", "");
    vi.stubEnv("AUTH_URL", "");
    vi.stubEnv("SUPABASE_URL", "");
    vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "");

    const request = new NextRequest(
      "https://fragbasic-pr-36.vercel.app/account/confirm?code=test-code",
    );
    const response = await confirmAccountGet(request);

    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe(
      "https://fragbasic-pr-36.vercel.app/account?notice=unavailable",
    );
    expect(response.headers.get("location")).not.toContain(CANONICAL_ORIGIN);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(response.headers.get("referrer-policy")).toBe("no-referrer");
  });
});

describe("env-validation: local and CI workflows", () => {
  it("supports disposable CI workflow without production secrets", () => {
    const ciEnv = {
      CI: "true",
      E2E_DATABASE: "1",
      DATABASE_URL:
        "postgres://fragbasic:ci-only-password@127.0.0.1:5432/fragbasic_test",
      AUTH_SECRET: "ci-only-secret-not-for-production-use",
      AUTH_URL: "http://127.0.0.1:3100",
    };
    expect(resolveEnvValidationMode(ciEnv)).toBe("ci");
    const report = validateEnvironment(ciEnv);
    expect(report.mode).toBe("ci");
    expect(report.errors).toBe(0);
  });

  it("preserves local development loopback origins and optional Supabase Auth", () => {
    const localEnv = {
      DATABASE_URL: "postgresql://user:pass@localhost:5432/fragbasic",
      AUTH_SECRET: "local-dev-secret-that-is-at-least-32-characters",
      ADMIN_EMAIL: "admin@example.com",
      ADMIN_PASSWORD_HASH_B64: VALID_BCRYPT_B64,
      AUTH_URL: "http://localhost:3000",
      ACCOUNT_SITE_URL: "http://localhost:3000",
    };
    expect(resolveEnvValidationMode(localEnv)).toBe("local");
    expect(validateEnvironment(localEnv).errors).toBe(0);

    const localSupabase = {
      ...localEnv,
      SUPABASE_URL: "http://127.0.0.1:54321",
      SUPABASE_PUBLISHABLE_KEY: "sb_publishable_local_key",
    };
    expect(resolveAccountOrigin(localSupabase)).toBe("http://localhost:3000");
    expect(getAccountConfig(localSupabase)).toEqual({
      url: "http://127.0.0.1:54321",
      key: "sb_publishable_local_key",
      origin: "http://localhost:3000",
    });

    // Rejects invalid key format even locally
    expect(
      validateEnvironment({
        ...localEnv,
        SUPABASE_PUBLISHABLE_KEY: "not-a-publishable-key",
      }).errors,
    ).toBe(2);
  });
});

describe("env-validation: upload-provider alignment with runtime consumers", () => {
  const PROD_WITHOUT_UPLOADS = {
    ...VALID_PROD_ENV,
    CLOUDINARY_CLOUD_NAME: "",
    CLOUDINARY_API_KEY: "",
    CLOUDINARY_API_SECRET: "",
    SUPABASE_SERVICE_ROLE_KEY: "",
  };

  it("requires at least one complete upload provider in production", () => {
    const report = validateEnvironment(PROD_WITHOUT_UPLOADS);
    expect(report.errors).toBe(1);
    expect(
      report.checks.find((c) => c.label === "Catalog image upload storage")
        ?.status,
    ).toBe("MISSING/INVALID");
  });

  it("accepts complete Cloudinary or complete Supabase Storage in production", () => {
    expect(validateEnvironment(VALID_PROD_ENV).errors).toBe(0);

    const supabaseStorageOnly = {
      ...PROD_WITHOUT_UPLOADS,
      SUPABASE_URL: "https://project-ref.supabase.co",
      SUPABASE_SERVICE_ROLE_KEY: "sb_secret_service_role_key",
      SUPABASE_STORAGE_BUCKET: "mousepads",
    };
    expect(validateEnvironment(supabaseStorageOnly).errors).toBe(0);
  });

  it("rejects false-positive Supabase Storage when only NEXT_PUBLIC_SUPABASE_URL is set without SUPABASE_URL", () => {
    // src/server/catalog-image-upload.ts reads process.env.SUPABASE_URL only, never NEXT_PUBLIC_SUPABASE_URL.
    const falsePositiveEnv = {
      ...PROD_WITHOUT_UPLOADS,
      SUPABASE_URL: "",
      NEXT_PUBLIC_SUPABASE_URL: "https://project-ref.supabase.co",
      SUPABASE_SERVICE_ROLE_KEY: "sb_secret_service_role_key",
    };
    const report = validateEnvironment(falsePositiveEnv);
    expect(report.errors).toBeGreaterThan(0);
    expect(
      report.checks.find((c) => c.label === "Supabase Storage upload configuration")
        ?.status,
    ).toBe("MISSING/INVALID");
    expect(
      report.checks.find((c) => c.label === "Catalog image upload storage")
        ?.status,
    ).toBe("MISSING/INVALID");
  });

  it("rejects partial Cloudinary, invalid Cloudinary cloud name, and invalid explicit SUPABASE_STORAGE_BUCKET", () => {
    expect(
      validateEnvironment({
        ...PROD_WITHOUT_UPLOADS,
        CLOUDINARY_CLOUD_NAME: "fragbasic",
        CLOUDINARY_API_KEY: "123456",
      }).errors,
    ).toBeGreaterThan(0);

    expect(
      validateEnvironment({
        ...VALID_PROD_ENV,
        CLOUDINARY_CLOUD_NAME: "fragbasic/evil",
      }).errors,
    ).toBeGreaterThan(0);

    expect(
      validateEnvironment({
        ...PROD_WITHOUT_UPLOADS,
        SUPABASE_URL: "https://project-ref.supabase.co",
        SUPABASE_SERVICE_ROLE_KEY: "sb_secret_service_role_key",
        SUPABASE_STORAGE_BUCKET: "",
      }).errors,
    ).toBeGreaterThan(0);

    expect(
      validateEnvironment({
        ...PROD_WITHOUT_UPLOADS,
        SUPABASE_URL: "https://project-ref.supabase.co",
        SUPABASE_SERVICE_ROLE_KEY: "sb_secret_service_role_key",
        SUPABASE_STORAGE_BUCKET: "mousepads/nested",
      }).errors,
    ).toBeGreaterThan(0);
  });
});
