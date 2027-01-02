# Contributing to FragBasic

Contributions are welcome for application code, catalog data, accessibility, docs, and bug fixes. Open an issue first for large features or catalog schema changes; keep PRs focused without unrelated churn.

## Development Setup

Requirements: Node.js matching `engines.node` in `package.json`, npm, and PostgreSQL (local or Supabase).

```bash
npm ci
cp .env.example .env   # PowerShell: Copy-Item .env.example .env
npm run db:migrate     # Supabase projects already provide auth roles/schema
npm run dev            # http://localhost:3000
```

Catalog pages require a reachable `DATABASE_URL`. Optional services: Auth.js admin CMS (`ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH_B64`, `AUTH_SECRET`), uploads (`CLOUDINARY_*` or `SUPABASE_*`), and Supabase Auth visitor accounts (`SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, redirect `https://fragbasic.com/account/confirm` or `http://localhost:3000/account/confirm`).

### Disposable Local PostgreSQL Testing

Plain PostgreSQL lacks Supabase's `anon`/`authenticated` roles and `auth` schema. Override `DATABASE_URL` and clear external `.env` vars so remote/production services are never touched:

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

`scripts/seed-e2e.ts` and `src/db/account-visibility.test.ts` refuse non-local hosts.

### Agent Skills (Optional)

Restore pinned workspace skills into `.agents/skills/` with `npx skills install --frozen-lockfile`.

## Making Changes

- Follow existing TypeScript, React, Tailwind, and Zod (`src/schemas/`) conventions.
- Generate schema migrations with `npm run db:generate -- --name=<change>`; never edit applied migrations (`drizzle/0000_baseline.sql`, etc.).
- Treat product assessments as sourced editorial data, not lab measurements unless measured.
- Only contribute assets you have rights to use; note attribution/licensing in the PR.
- Add focused tests for behavior, schema, or filter changes; verify UI changes at desktop and mobile widths.

## Validation

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

For schema, RLS, catalog, or SEO changes, also run `npm run db:check`, `python3 -m unittest discover -s scripts -p "test_*.py"`, `npm run test:e2e`, and `npm run audit:seo` / `npm run audit:performance` as applicable. Note any skipped checks in the PR.

## Production Migration & Deployment Procedure

Never connect local dev scripts or tests to production. Production migrations require explicit maintainer approval.

### Database Roles & RLS

- Drizzle queries (`src/db/index.ts`) run strictly server-side as the privileged PostgreSQL role, never as `anon` or `authenticated`.
- All 7 catalog tables (`best_pages`, `comparisons`, `glasspads`, `guides`, `iems`, `mouse_skates`, `mousepads`) have RLS enabled with zero client policies and `PUBLIC`/`anon`/`authenticated` privileges revoked (`0002_lockdown_catalog_tables.sql`). Account tables (`accounts`, `setups`, `setup_items`, `gear_models`) retain minimal explicit grants and RLS (`0000_baseline.sql`, `0001_account_visibility_rls.sql`).
- Keep `SUPABASE_SERVICE_ROLE_KEY` strictly server-only and Production-scoped.

### Backup, Scoping & Verification

1. **Backup**: Verify a full PostgreSQL backup or Supabase PITR checkpoint before migrating (`npm run db:snapshot` exports catalog JSON only, not accounts/auth).
2. **Vercel Build Command**: Keep `npm run build` (not bare `next build`) so `scripts/check-env.ts --deployment-gate` runs on every Production/Preview build.
3. **Production scoping**: Scope production `DATABASE_URL`, `AUTH_SECRET`, `ADMIN_*`, `AUTH_URL=https://fragbasic.com`, `ACCOUNT_SITE_URL=https://fragbasic.com`, `SUPABASE_*`, and upload keys strictly to **Production**.
4. **Preview isolation**: Preview builds fail closed unless `PREVIEW_DATABASE_ISOLATED=1` is set with a dedicated non-production `DATABASE_URL` and explicit `https://` origin.
5. **Disposable verification**: Verify fresh init and upgrade from `0000`/`0001` on disposable PostgreSQL 17, then run `db:check`, live RLS `npm test`, `npm run build`, and `npm run test:e2e`.

### Migration Order & Rollback

1. Confirm pre-migration backup and inspect current `drizzle.__drizzle_migrations`, `relrowsecurity`, `pg_policies`, and grants read-only.
2. Run `npm run db:migrate` and re-verify RLS (`relrowsecurity = true` on all 14 `public` tables) and privileges.
3. Deploy the application release.
4. **Rollback**: Revert app regressions via Vercel rollback or reverting `master`. Do **not** roll back RLS/lockdown migrations (`0001`, `0002`) to weaker policies; use a forward fix or PITR restore.

### Caching & Page Refresh

- Public pages cache for 1 day (`revalidate = 86400`) and share one cached copy of each catalog table (`src/server/catalog/shared-read.ts`). CMS saves refresh affected pages immediately via `revalidateCatalog`.
- Direct scripts (`skates:import:apply`, `glasspads:india:apply`, `affiliates:regional:apply`), migrations, and SQL bypass `revalidateCatalog` — redeploy on Vercel after running them against production (and restart `next dev` locally).
- When a cached page reads a new catalog module, register its path in `src/server/catalog/revalidate.ts` (`revalidate.test.ts` enforces this).
- Use `Link` from `@/components/link` on public pages so prefetching happens on hover/touch.

### Post-Deploy Smoke Tests

- Verify `GET /api/auth/providers` and `GET /account/confirm` emit `https://fragbasic.com`.
- Verify `GET /account` returns `200`, `noindex, nofollow`, `Cache-Control: private, no-store`, and no canonical tag.
- Run `npm run audit:seo` against `https://fragbasic.com` (expect `0` issues/duplicates).

## Pull Requests & Security

- Summarize the problem, approach, user-visible/schema changes, validation results, and any limitations.
- Contributions are licensed under MIT; identify any third-party material.
- Report security issues privately via GitHub private vulnerability reporting or maintainer contact — never post secrets or exploits publicly.
