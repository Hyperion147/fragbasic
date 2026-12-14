# FragBasic

FragBasic is an FPS gear database for people who care how gear actually feels in-game. It tracks mousepads, glasspads, IEMs, mouse skates, best-pick guides, and side-by-side comparisons with practical notes for games like VALORANT, CS2, Apex, and general tracking-heavy FPS.

[![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=nextdotjs)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=111)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=fff)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-38bdf8?logo=tailwindcss&logoColor=fff)](https://tailwindcss.com/)

Live site: [https://fragbasic.fun](https://fragbasic.fun)

## What It Does

- Browse a structured mousepad database with speed, control, stopping power, texture, base, humidity resistance, price, and India availability.
- Explore a dedicated glasspad database for hard-surface pads and their tradeoffs.
- Compare published mousepad matchups or build a custom 2-3 pad comparison in Universal Compare.
- Browse gaming IEMs by imaging, clarity, soundstage, comfort, tuning, value, and buying notes.
- Compare and browse mouse skates by material, speed, stopping power, durability, and glasspad compatibility.
- Open curated `/best` guides for control pads, speed pads, glasspads, humid-room picks, and FPS-specific recommendations.

## Architecture & Stack

- **Framework**: Next.js 16 (App Router), React 19, TypeScript 5, Tailwind CSS 4
- **Database & Validation**: PostgreSQL with Drizzle ORM (`src/db/schema.ts`), validated with Zod (`src/schemas/`), and served through domain catalog readers (`src/server/`)
- **UI & Charts**: Radix UI / shadcn-style primitives, Recharts, Lucide icons
- **Auth & Uploads**: Auth.js admin CMS (`/cms67`), Supabase Auth for visitor accounts (`/account`), Cloudinary (primary) or Supabase Storage for catalog images
- **SEO & Analytics**: Next.js Metadata API (`src/lib/seo.ts`), JSON-LD structured data, generated `sitemap.xml`, `robots.txt`, `manifest.webmanifest`, Vercel Analytics & Speed Insights

## Repository Map

```txt
src/app                 App Router pages, API routes, CMS (/cms67), sitemap, robots, manifest
src/components          Shared UI, product cards, browsers, charts, compare tools
src/features/admin      CMS editors, hooks, and API clients
src/features/landing    Home page sections and landing experience
src/features/setup-catalog  Account setup gear catalog helpers
src/server              Catalog repositories, public readers, integrity checks, auth
src/db                  PostgreSQL connection, Drizzle schema, integrity check CLI
src/schemas             Zod validation schemas for catalog records
src/lib                 Formatting, filtering, finder scoring, comparison logic, SEO helpers
src/types               Domain types for mousepads, IEMs, accessories, and comparisons
drizzle                 SQL migrations and Drizzle snapshots
scripts                 E2E seeding, env check, image migration, SEO and performance audits
public                  Brand assets, OG image, icons, llms.txt, OKF knowledge bundle
```

## SEO

- Canonical domain: `https://fragbasic.fun`
- Sitemap: `https://fragbasic.fun/sitemap.xml` (submit in Google Search Console)
- Robots: `https://fragbasic.fun/robots.txt`
- Web manifest: `https://fragbasic.fun/manifest.webmanifest`
- Social preview image: `public/og-image.png`
- Structured data: WebSite, CollectionPage, BreadcrumbList, and Product JSON-LD

## User Accounts & Setup Catalog

At `/account`, visitors can create an account or sign in using an emailed link, maintain a profile, create multiple setups, link catalog gear to each setup, and choose private, unlisted, or public visibility. Public profiles are available at `/profiles/[username]` when both the account and individual setups are published. CMS administrators use `/cms67`.

Configure Supabase Authentication for each deployment:

1. Set `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` (the `sb_publishable_…` key under Settings → API Keys). Set `ACCOUNT_SITE_URL` to the origin where visitors open the account page, or use `AUTH_URL`.
2. In Authentication → URL Configuration, set the production Site URL and allow `https://fragbasic.fun/account/confirm`. For local testing allow `http://localhost:3000/account/confirm`.
3. Enable Email sign-in and new user signups. Use `{{ .ConfirmationURL }}` in the confirmation and magic-link email templates. Enable a verified custom SMTP sender for public users. Open the emailed link in the same browser that requested it.

The account setup picker reads `GET /api/account/setup-catalog`, grouping text-only options by `mouse`, `keyboard`, `monitor`, `mousepad`, and `iem` from `public.gear_models` alongside published mousepad, glasspad, and IEM reviews.

## Database & Migrations

`drizzle/0000_baseline.sql` creates the catalog tables, the normalized `accounts → setups → setup_items → gear_models` graph with row-level security, account-provisioning trigger, and initial `public.gear_models` seed.

- **Supabase-backed databases**: Already provide the `anon`/`authenticated` roles and `auth` prerequisites (`auth.users`, `auth.uid()`), so `npm run db:migrate` applies directly.
- **Disposable plain PostgreSQL instances**: Require the pre-migration auth bootstrap step in [`.github/workflows/ci.yml`](.github/workflows/ci.yml) (`Bootstrap disposable PostgreSQL auth prerequisites`) before running `npm run db:migrate`.
- Apply pending migrations: `npm run db:migrate`
- Generate a new migration after schema changes: `npm run db:generate -- --name=<change>` (do not edit the applied baseline migration)
- Run read-only catalog integrity checks: `npm run db:check`

## Local Development

1. Install dependencies:

   ```bash
   npm ci
   ```

2. Copy `.env.example` to `.env` and configure `DATABASE_URL`, `AUTH_SECRET`, `AUTH_URL`, admin credentials (`ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH_B64`), image storage (`CLOUDINARY_*` or `SUPABASE_*`), and Supabase Auth keys (`SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`). Never commit real secrets.

3. Apply database migrations (if using a plain disposable local PostgreSQL instance instead of Supabase, first run the auth bootstrap in [`.github/workflows/ci.yml`](.github/workflows/ci.yml)) and start the development server:

   ```bash
   npm run db:migrate
   npm run dev
   ```

4. Open `http://localhost:3000`.

## Verification & Release Checks

- `npm run release:check`: runs `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build`
- `npm run typecheck`: runs `next typegen` followed by `tsc --noEmit`
- `npm run env:check`: verifies database, authentication, and upload configuration without printing credentials
- `npm run db:check`: runs read-only schema, image URL, and reference-integrity checks across the catalog
- `npm run test:e2e`: runs Playwright checks (desktop/mobile accessibility, keyboard navigation, SEO behavior, and protected API routes) against a production build
- `npm run audit:seo`: crawls `sitemap.xml` to verify status codes, metadata, canonicals, H1s, alt text, and JSON-LD breadcrumbs
- `python3 -m unittest discover -s scripts -p "test_*.py"`: runs Python unit tests for the SEO audit
- `npm run audit:performance`: writes mobile Lighthouse reports while the production server runs on port 3100

CI uses a disposable PostgreSQL service for authenticated mutation tests. Never set `E2E_DATABASE=1` against the real catalog; `scripts/seed-e2e.ts` refuses remote databases.

## Contributing and License

See [CONTRIBUTING.md](CONTRIBUTING.md) for development setup, contribution guidelines, and validation commands. FragBasic is licensed under the [MIT License](LICENSE). Third-party assets and trademarks may have separate terms.
