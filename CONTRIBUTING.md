# Contributing to FragBasic

Thanks for helping improve FragBasic. Contributions are welcome for the application, catalog data, documentation, accessibility, and bug fixes.

## Before You Start

- For a small fix, open a pull request with a clear description.
- For a larger feature or a change that affects catalog structure, open an issue first to discuss the approach.
- Search existing issues and pull requests so work is not duplicated.
- Keep changes focused. Avoid unrelated formatting or refactoring in the same pull request.

## Development Setup

You need Node.js matching `engines.node` in `package.json`, npm, and a PostgreSQL database (for example a local PostgreSQL instance or Supabase project).

1. Fork the repository and clone your fork.
2. Install dependencies:

   ```bash
   npm ci
   ```

3. Copy `.env.example` to `.env` (on Windows PowerShell: `Copy-Item .env.example .env`) and configure `DATABASE_URL` plus any optional auth or upload variables you need. Keep real secrets in your local `.env`, never in commits or pull requests.
4. Initialize the database and apply migrations:
   - **Supabase-backed development environments**: Supabase projects already include the required `anon` / `authenticated` roles, `auth.users`, and `auth.uid()`, so run `npm run db:migrate` directly.
   - **Disposable plain PostgreSQL test environments**: Plain PostgreSQL does not include Supabase's auth roles or `auth` schema. Start the loopback-only PostgreSQL 17 container (`docker compose -f docker-compose.test.yml up -d --wait`), apply `scripts/test-db-bootstrap.sql` (also consumed by [`.github/workflows/ci.yml`](.github/workflows/ci.yml)), and then run `npm run db:migrate`.

   ```bash
   npm run db:migrate
   ```

5. Start the local development server:

   ```bash
   npm run dev
   ```

6. Open `http://localhost:3000`.

The public catalog and editorial guides are backed by PostgreSQL via Drizzle ORM (`src/db/schema.ts`, `src/server/`). Building or serving catalog pages requires a reachable `DATABASE_URL`. CMS admin authentication uses Auth.js credentials (`ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH_B64`, `AUTH_SECRET`); image uploads use Cloudinary (`CLOUDINARY_*`) or Supabase Storage (`SUPABASE_*`); visitor accounts use Supabase Auth (`SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`).

For disposable local RLS, catalog, and E2E testing against `docker-compose.test.yml` only, override `DATABASE_URL` and clear external service variables so `.env` production or remote credentials cannot be loaded:

```bash
docker compose -f docker-compose.test.yml up -d --wait
TEST_DB_URL="postgres://fragbasic:local-test-only-password@127.0.0.1:55432/fragbasic_test"
psql "$TEST_DB_URL" -v ON_ERROR_STOP=1 -f scripts/test-db-bootstrap.sql
env DATABASE_URL="$TEST_DB_URL" E2E_DATABASE=1 \
  CLOUDINARY_CLOUD_NAME="" CLOUDINARY_API_KEY="" CLOUDINARY_API_SECRET="" \
  SUPABASE_URL="" SUPABASE_SERVICE_ROLE_KEY="" SUPABASE_PUBLISHABLE_KEY="" \
  NEXT_PUBLIC_SUPABASE_URL="" NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY="" ACCOUNT_SITE_URL="" \
  sh -c 'npm run db:migrate && npm run test:e2e:seed && npm run db:check && ACCOUNT_RLS_TEST_DATABASE_URL="$DATABASE_URL" npm test'
docker compose -f docker-compose.test.yml down -v
```

`scripts/seed-e2e.ts` and `src/db/account-visibility.test.ts` both refuse non-local database hosts.

### Agent Skills (Optional)

Workspace agent skills are pinned in `skills-lock.json` and installed locally into the gitignored `.agents/skills/` directory. Restore them with:

```bash
npx skills install --frozen-lockfile
```

## Making Changes

- Follow the existing TypeScript, React, and Tailwind patterns in the area you change.
- Keep product-specific behavior in the relevant domain module instead of duplicating it across pages.
- For catalog records and schemas, follow the existing Zod schemas in `src/schemas/`, use unique slugs, and keep ratings, references, and specifications internally consistent. If modifying the database schema, generate a new migration with `npm run db:generate -- --name=<change>` and never edit `drizzle/0000_baseline.sql`.
- Treat product assessments as sourced editorial data, not laboratory measurements unless they were actually measured. Include useful source or freshness information where the existing model supports it.
- Only contribute text, images, logos, and other assets that you created or have permission to use. Mention attribution and license details in the pull request. Product trademarks and third-party materials remain subject to their owners' rights and are not relicensed by this repository's MIT license.
- Add or update focused tests when changing behavior, schemas, filters, or data helpers.
- For user-facing changes, check the relevant page at desktop and mobile sizes and include screenshots in the pull request when useful.
- Update documentation when a change affects setup, contributor workflows, or user-facing behavior.

## Validation

Run the checks relevant to your change before opening a pull request:

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

When changing database records, schemas, or SEO behavior, also run `npm run db:check`, `python3 -m unittest discover -s scripts -p "test_*.py"`, and `npm run test:e2e` against a disposable local database. If a check cannot run because required local services or credentials are unavailable, say which check was skipped and why in the pull request.

## Production Migration & Deployment Procedure

Never connect local dev scripts or test suites to production. Apply production migrations only with explicit maintainer approval.

### Server Database Role Requirements

- Application queries (`src/db/index.ts`, Drizzle ORM via `DATABASE_URL`) run strictly server-side using the table-owner / privileged PostgreSQL role (for example, `postgres` on Supabase). The application never queries catalog or account tables as `anon` or `authenticated`.
- All 7 catalog tables (`best_pages`, `comparisons`, `glasspads`, `guides`, `iems`, `mouse_skates`, `mousepads`) have RLS enabled with zero client policies and all privileges revoked from `PUBLIC`, `anon`, and `authenticated` (`0002_lockdown_catalog_tables.sql`). Account tables (`accounts`, `setups`, `setup_items`, `gear_models`) retain only minimal explicit grants and RLS policies (`0000_baseline.sql`, `0001_account_visibility_rls.sql`).
- On Supabase, `service_role` retains its platform-managed `BYPASSRLS` privileges for server-side Supabase operations (such as Supabase Storage fallback uploads via `SUPABASE_SERVICE_ROLE_KEY`). Migration `0002` intentionally does not alter `service_role`; keep `SUPABASE_SERVICE_ROLE_KEY` strictly server-only and Production-scoped.

### 1. Backup & Recovery

- Before applying any production migration, verify a current full PostgreSQL backup or Supabase Point-in-Time Recovery (PITR) checkpoint (or take a full `pg_dump` covering both catalog and account schemas).
- `npm run db:snapshot` exports catalog JSON only (excluding `accounts`, `setups`, `setup_items`, `gear_models`, and auth state) and is **not** a complete database backup.

### 2. Vercel Build Command, Environment Scoping & Preview Isolation

- **Vercel Build Command**: Keep the project Build Command set to `npm run build` (do not override to bare `next build`) so `tsx scripts/check-env.ts --deployment-gate` runs automatically on every Vercel Production and Preview build without needing a separate `vercel.json`.
- **Production scope only**: Scope production `DATABASE_URL`, `AUTH_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH_B64`, `AUTH_URL=https://fragbasic.fun`, `ACCOUNT_SITE_URL=https://fragbasic.fun`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, and upload provider credentials (`CLOUDINARY_*` or `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`) exclusively to **Production** in Vercel. Production builds fail closed unless `AUTH_URL` (and optional `ACCOUNT_SITE_URL`) resolve strictly to `https://fragbasic.fun` and at least one complete upload provider is configured.
- **Preview isolation (fail closed)**: URL validation alone does **not** prove database isolation; true isolation requires separate Vercel environment scoping and a separate non-production database. Preview builds fail closed unless `PREVIEW_DATABASE_ISOLATED=1` is explicitly set alongside a dedicated non-production Preview `DATABASE_URL`. If isolated preview infrastructure is not provisioned, leave Preview unconfigured (blocking preview builds or disabling non-`master` builds via Vercel's Ignored Build Step) rather than sharing production credentials. Preview authentication has no production-origin fallback and requires an explicit non-production `https://` origin if enabled.

### 3. Staging / Disposable Verification

- Verify both fresh database initialization and upgrade from `0000`/`0001` against disposable PostgreSQL 17 (`docker-compose.test.yml` + `scripts/test-db-bootstrap.sql`), then run `npm run db:check`, `ACCOUNT_RLS_TEST_DATABASE_URL="$DATABASE_URL" npm test`, `npm run build`, and `npm run test:e2e`.

### 4. Migration Application Order

1. Confirm pre-migration full database backup is available.
2. Inspect current migration history and effective privileges read-only (`drizzle.__drizzle_migrations`, `pg_class.relrowsecurity`, `pg_policies`, `has_table_privilege`, `has_function_privilege`).
3. Apply backward-compatible pending migrations (`npm run db:migrate`) against the target database.
4. Re-verify `drizzle.__drizzle_migrations`, RLS flags (`relrowsecurity = true` on all 14 `public` tables), active policies on `setups`/`setup_items`, and effective `PUBLIC`/`anon`/`authenticated` privileges.
5. Confirm Vercel Production environment variables and Supabase Auth URL/SMTP settings, then deploy the application release.

### 5. Page Refresh

- Public pages are cached for a day (`revalidate = 86400`) to stay within Vercel's usage limits. A CMS save refreshes the pages it affects right away through `revalidateCatalog`.
- Scripts (`skates:import:apply`, `glasspads:india:apply`, `affiliates:regional:apply`), migrations and direct SQL bypass that refresh. After running one against production, redeploy from Vercel, or the old data can stay up for a day.
- Public pages share one cached copy of each catalog table (`src/server/catalog/shared-read.ts`), so building or visiting a page does not download the tables again. A CMS save and every new deployment start a fresh copy. `next dev` keeps its copy too: restart it after changing the database outside the CMS.
- When a cached page starts reading from another catalog module, add its path in `src/server/catalog/revalidate.ts`. `revalidate.test.ts` fails if one is missing.
- Import `Link` from `@/components/link` on public pages. It loads a page ahead on hover or touch, not for every link in view.

### 6. Application Rollback

- Roll back application regressions via Vercel instant rollback or reverting the application commit on `master`.
- Do **not** roll back privacy or privilege-hardening migrations (`0001_account_visibility_rls`, `0002_lockdown_catalog_tables`) to weaker authorization policies as a routine rollback.
- If a schema change causes an outage, prefer a forward-fix migration or restore from the pre-migration full PostgreSQL backup/PITR checkpoint during a coordinated recovery window.

### 7. Post-Deploy Production Smoke Tests

- Confirm read-only migration history and effective privilege checks pass.
- Verify `GET /api/auth/providers` and `GET /account/confirm` emit `https://fragbasic.fun` (never `localhost`).
- Verify `GET /account` returns `200`, `noindex, nofollow`, `Cache-Control: private, no-store`, no `<link rel="canonical">`, and renders the sign-in form.
- Run `npm run audit:seo` against `https://fragbasic.fun` (expect 0 issues and 0 duplicates).
- With explicit authorization, validate magic-link delivery, private-account-overrides-public-setup visibility on `/profiles/[username]` (and PostgREST if enabled), and CMS auth + Cloudinary upload, then clean up disposable test records.

## Pull Requests

- Use a descriptive title and explain the problem and the approach.
- Link the related issue, if there is one.
- Summarize user-visible changes and note any data or schema changes.
- Include screenshots for meaningful UI changes.
- List the validation commands you ran and their results.
- Call out any follow-up work or known limitations.

By submitting a contribution, you agree that your contribution is provided under the repository's MIT License. You confirm that you have the right to submit it and that you identify any third-party material and its terms.

## Reporting Security Issues

Please do not include credentials, private user information, or exploitable details in a public issue. Use GitHub's private vulnerability reporting for this repository if it is enabled; otherwise contact the maintainer privately through their public GitHub contact information.
