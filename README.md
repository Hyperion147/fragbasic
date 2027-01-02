# FragBasic

FragBasic is an FPS gear database for mousepads, glasspads, gaming IEMs, mouse skates, curated `/best` guides, and side-by-side comparisons tailored to VALORANT, CS2, Apex, and tracking-heavy FPS.

[![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=nextdotjs)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=111)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=fff)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-38bdf8?logo=tailwindcss&logoColor=fff)](https://tailwindcss.com/)

Live site: [https://fragbasic.com](https://fragbasic.com)

## Stack

- **Framework**: Next.js 16 (App Router), React 19, TypeScript 5, Tailwind CSS 4
- **Data**: PostgreSQL + Drizzle ORM (`src/db/schema.ts`), Zod (`src/schemas/`), domain readers (`src/server/`)
- **UI**: Radix UI / shadcn primitives, Recharts, Lucide icons
- **Auth & Media**: Auth.js admin CMS (`/cms67`), Supabase Auth visitor accounts (`/account`), Cloudinary (primary) / Supabase Storage
- **SEO & Analytics**: Next.js Metadata API (`src/lib/seo.ts`), JSON-LD, `sitemap.xml`, `robots.txt`, `manifest.webmanifest`, Vercel Analytics & Speed Insights

## Repository Map

```txt
src/app                     App Router pages, API routes, CMS (/cms67), sitemap, robots, manifest
src/components              Shared UI, product cards, browsers, charts, compare tools
src/features/admin          CMS editors, hooks, and API clients
src/features/landing        Home page sections and landing experience
src/features/setup-catalog  Account setup gear catalog helpers
src/server                  Catalog repositories, public readers, integrity checks, auth
src/db                      PostgreSQL connection, Drizzle schema, integrity check CLI
src/schemas                 Zod validation schemas for catalog records
src/lib                     Formatting, filtering, finder scoring, comparison logic, SEO helpers
src/types                   Domain types for mousepads, IEMs, accessories, and comparisons
drizzle                     SQL migrations and Drizzle snapshots
scripts                     E2E seeding, env check, image migration, SEO and performance audits
public                      Brand assets, OG image, icons, llms.txt, OKF knowledge bundle
```

## Quickstart

```bash
npm ci
cp .env.example .env
npm run db:migrate
npm run dev
```

For full setup (Supabase Auth, disposable PostgreSQL 17 testing, migrations, verification commands, and deployment procedures), see [CONTRIBUTING.md](CONTRIBUTING.md). For domain boundaries and data authorship, see [OWNERSHIP.md](OWNERSHIP.md).

## License

MIT — see [LICENSE](LICENSE). Third-party assets and trademarks remain property of their respective owners.
