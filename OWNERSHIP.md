# FragBasic — Project Ownership & Domain Notes

## Product & Audience

FragBasic ([https://fragbasic.fun](https://fragbasic.fun)) turns gaming mousepads, glasspads, IEMs, and mouse skates into structured **feel + specs** data so FPS players (VALORANT, CS2, Apex Legends, tracking-heavy FPS) can browse, filter, and compare faster than reading scattered reviews.

## Content Authorship

Product ratings and editorial notes are synthesized from community reviews, manufacturer specifications, and editorial assessments—not personal laboratory measurements across the entire catalog. Ownership of the codebase means owning the **schemas, validation, comparison/finder logic, UI, and SEO**, not claiming lab instrumentation for every entry.

## Domain Boundaries

- **Mousepads & Glasspads**: Treated as separate admin/storage tables (`mousepads`, `glasspads`) with distinct category/surface guards, but read as one combined pad catalog for public browsing, detail pages (`/mousepads/[slug]`), comparisons, and editorial cross-references.
- **Feel vs. Specs**:
  - **Feel** (`MousepadFeelRating`): required numerical attributes (`speed`, `control`, `stoppingPower`, `staticFriction`, `dynamicFriction`, `microAdjustments`, plus `ratingConfidence`). Missing or invalid feel numbers fail Zod validation and schema checks (`npm run db:check`).
  - **Specs**: physical and commercial attributes (`surface`, `base`, `softness`, `sizes`, `price`, `availability`, `texture`, `environment`, `recommendedFor`, `avoidIf`).
- **IEMs & Mouse Skates**: Separate schemas (`src/schemas/iem.ts`, `src/schemas/accessory.ts`), repositories, and browse/compare views.
- **Editorial Content**: Published comparisons (`/mousepads/compare/[slug]`), best-pick pages (`/best/[slug]`), and guides (`/mousepads/guides/[slug]`) reference pad slugs checked at write time and by `src/server/catalog/health.ts`.
- **User Accounts**: Supabase Auth at `/account` with normalized `accounts → setups → setup_items → gear_models` tables and Postgres RLS.

## Known Domain & Product Risks

- **Sourced community ratings**: Subjective feel scores depend on keeping editorial notes, sources, and `ratingConfidence` transparent.
- **Thinner IEM expertise**: IEM judgments have less hands-on coverage than mousepads and rely more heavily on external consensus and freshness dates.
- **Account visibility & historical setup gear**: Account profile-level visibility precedence over setup visibility and preserving unpublished/removed gear selections in saved setups remain intentionally deferred to dedicated security/schema milestones.
