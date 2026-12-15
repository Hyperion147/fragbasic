<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## FragBasic Engineering Rules

Refer to `README.md`, `CONTRIBUTING.md`, and `OWNERSHIP.md` for architecture, setup, and domain context; do not duplicate them.

### Product & Workflow

- FragBasic is an FPS gear research and comparison platform. Prioritize accurate data, transparent recommendations, useful comparisons, and editorial credibility.
- Match process to scope:
  - Small fixes: inspect relevant code, add a targeted regression test when behavior changes, implement, verify.
  - Medium/large features or schema changes: clarify material product decisions before coding, break into small verifiable slices, review, verify.
- Keep working plans in conversation, Antigravity artifacts, or GitHub Issues rather than creating scratch `tasks/` files in the repository.
- Inspect existing code before editing. Extend established components and domain services before introducing new abstractions.
- Avoid unrelated refactoring, dependency changes, formatting churn, or unnecessary documentation.

### Architecture

- Follow existing Next.js App Router (`src/proxy.ts`, typed routes), React, TypeScript (`strict`), Drizzle, PostgreSQL, and Zod conventions.
- Consult `node_modules/next/dist/docs/` before framework-specific changes.
- Prefer Server Components for non-interactive public content; preserve `CatalogQuerySync` for URL-synced client filters.
- Preserve server-side authorization (`requireAdmin()` for CMS, Supabase `getUser()` for accounts), publication rules, serialized writes (`withCatalogWrite`), and cache invalidation (`revalidateCatalog`).

### Data, Privacy & Migrations

- Never access or mutate production databases during development or testing.
- Run fixture seeds, RLS tests, and mutating E2E checks only against a local disposable PostgreSQL database (`E2E_DATABASE=1`, loopback host, `fragbasic_*_{test,e2e,rls}` DB name), explicitly overriding or clearing `.env` production/external service variables.
- Preserve stable identifiers and existing user data. Never edit applied migrations; generate new ones with `npm run db:generate -- --name=<change>`.
- Private account visibility always overrides child setup visibility in both application queries and PostgreSQL RLS.
- Saved setup gear identity must remain independent of current review publication status. Never expose draft catalog records or private user data.

### Frontend, Accessibility & SEO

- Preserve the existing visual identity and shared design tokens unless a redesign is explicitly requested.
- Use accessible semantic HTML (single `<h1>` per page), keyboard interaction, visible focus states, `prefers-reduced-motion`, and responsive desktop/mobile layouts. Verify meaningful UI changes in a browser at desktop and mobile widths.
- Preserve SEO invariants: canonicals/OG metadata, `noindex`/`nofollow` on `/cms67` and `/account`, published-only `/sitemap.xml`, and valid JSON-LD (`BreadcrumbList`, `FAQPage`, and `Product` only on pages with truthful, eligible product data).
- Do not claim performance improvements without measurements.

### Verification

- Run verification proportionate to the affected functionality:
  - Always run `npm run lint`, `npm run typecheck`, and relevant `npm test` checks for code changes.
  - Run `python3 -m unittest discover -s scripts -p "test_*.py"` when touching SEO audit scripts.
  - Run `npm run db:check`, live RLS tests (`ACCOUNT_RLS_TEST_DATABASE_URL`), `npm run build`, and `npm run test:e2e` against the disposable local PostgreSQL 17 setup when changing schema, RLS, auth, catalog writes, routing, or UI behavior.
- Add behavioral regression tests for important logic, privacy, or schema changes.
- Always distinguish passed, failed, skipped, and unverified checks.

### Git & Completion

- Preserve existing user changes; work in a dedicated branch per meaningful feature or fix with logically grouped commits.
- Never commit `.env*`, secrets, or generated artifacts.
- Require explicit approval for pushes, pull requests, merges, deployments, and production migrations.
- Report implemented behavior, meaningful files changed, verification evidence, and remaining limitations. Do not repeat repository-wide audits or initiate unrelated cleanup cycles.
