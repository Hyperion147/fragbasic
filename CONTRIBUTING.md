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
   - **Disposable plain PostgreSQL test environments**: Plain PostgreSQL does not include Supabase's auth roles or `auth` schema. First apply the test-only `Bootstrap disposable PostgreSQL auth prerequisites` step from [`.github/workflows/ci.yml`](.github/workflows/ci.yml) to your disposable local database, then run `npm run db:migrate`.

   ```bash
   npm run db:migrate
   ```

5. Start the local development server:

   ```bash
   npm run dev
   ```

6. Open `http://localhost:3000`.

The public catalog and editorial guides are backed by PostgreSQL via Drizzle ORM (`src/db/schema.ts`, `src/server/`). Building or serving catalog pages requires a reachable `DATABASE_URL`. CMS admin authentication uses Auth.js credentials (`ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH_B64`, `AUTH_SECRET`); image uploads use Cloudinary (`CLOUDINARY_*`) or Supabase Storage (`SUPABASE_*`); visitor accounts use Supabase Auth (`SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`).

For disposable local E2E testing against a bootstrapped local PostgreSQL instance only, seed synthetic fixtures and verify catalog health with:

```bash
E2E_DATABASE=1 npm run test:e2e:seed
npm run db:check
```

`scripts/seed-e2e.ts` refuses non-local database hosts.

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
