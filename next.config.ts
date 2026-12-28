import type { NextConfig } from "next";
import legacyProductImages from "./src/lib/legacy-product-image-redirects.json";

/**
 * Supabase Storage host derived from the project URL, so staging and
 * production projects work without hardcoding.
 */
function getSupabaseImageHostname(): string | null {
  const rawUrl =
    process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;

  if (!rawUrl) return null;

  try {
    return new URL(rawUrl).hostname;
  } catch {
    return null;
  }
}

const supabaseImageHostname = getSupabaseImageHostname();

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), interest-cohort=()",
  },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  {
    key: "Content-Security-Policy",
    value:
      "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'",
  },
];

const privateNoStoreHeaders = [
  { key: "Cache-Control", value: "private, no-store" },
  { key: "X-Robots-Tag", value: "noindex, nofollow" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  env: {
    // Fixed into the server code at build time. See catalog/shared-read.ts.
    CATALOG_CACHE_VERSION: String(Date.now()),
  },
  experimental: {
    // Prerendering opens a database query per page. The catalog runs on a
    // pooled remote Postgres connection, so cap build concurrency to avoid
    // exhausting the pool and timing out page generation.
    cpus: 2,
    staticGenerationMaxConcurrency: 4,
  },
  images: {
    // Cloudinary images select their CDN loader per image. Local and Supabase
    // sources retain Next's responsive image optimization.
    qualities: [35, 75],
    // Supabase answers with `Cache-Control: private, no-cache`, so without a
    // long Next-side TTL every revalidation downloads and re-encodes again.
    // Cloudinary URLs are listed too, in case the custom loader is not active
    // in some environment, so they are still accepted by the optimizer.
    minimumCacheTTL: 2678400,
    remotePatterns: [
      ...(supabaseImageHostname
        ? [
            {
              protocol: "https" as const,
              hostname: supabaseImageHostname,
              port: "",
              pathname: "/storage/v1/object/public/**",
            },
          ]
        : []),
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        port: "",
        pathname: "/**",
      },
    ],
  },
  async redirects() {
    return [
      // Preserve indexed and shared image URLs after retiring the local copies.
      ...Object.entries(legacyProductImages).map(([source, destination]) => ({
        source,
        destination,
        permanent: true,
      })),
      {
        source: "/mousepads/brand/esptiger",
        destination: "/mousepads/brand/esports-tiger",
        permanent: true,
      },
      {
        source: "/guides",
        destination: "/mousepads/guides",
        permanent: true,
      },
      {
        source: "/glasspads",
        destination: "/mousepads/glasspads",
        permanent: true,
      },
      {
        source: "/admin",
        destination: "/cms67",
        permanent: false,
      },
      {
        source: "/admin/:path*",
        destination: "/cms67/:path*",
        permanent: false,
      },
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.fragbasic.fun" }],
        destination: "https://fragbasic.fun/:path*",
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
      {
        // The folder name carries a version, so a new model gets a new address.
        source: "/models/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
        ],
      },
      {
        source: "/cms67",
        headers: privateNoStoreHeaders,
      },
      {
        source: "/cms67/:path*",
        headers: privateNoStoreHeaders,
      },
      {
        source: "/admin",
        headers: privateNoStoreHeaders,
      },
      {
        source: "/admin/:path*",
        headers: privateNoStoreHeaders,
      },
      {
        source: "/go/:path*",
        headers: [
          { key: "Cache-Control", value: "no-store" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      },
      {
        source: "/api/admin/:path*",
        headers: privateNoStoreHeaders,
      },
      {
        source: "/api/auth/:path*",
        headers: privateNoStoreHeaders,
      },
      {
        source: "/account",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
      {
        source: "/account/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];
  },
};

export default nextConfig;
