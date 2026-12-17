# Mouse Skates Overhaul (SKATE-01 through SKATE-05) — Visual Acceptance Walkthrough

This walkthrough documents the redesigned FragBasic Mouse Skates catalog, product details, and side-by-side comparison experience (`SKATE-04` and `SKATE-05`), verified against the 61-product disposable preview dataset (`scripts/seed-mouse-skates-preview.ts`) on desktop (`1440×900`) and mobile (`390×844`) in both dark and light themes.

---

## 1. Catalog Browsing, Filtering & Comparison Dock (SKATE-04)

- **URL-synced discovery**: Filter by brand, contact material (including `Unknown`), shape (`Dots`, `Donuts`, `Pills`, `Mouse-specific`), mousepad surface compatibility (`Cloth`, `Hybrid`, `Glass`, `Plastic`, `Unverified`), and objective thickness sorting.
- **Sticky comparison dock**: Select up to 3 skates directly from catalog cards and launch `/accessories/mouse-skates/compare` without losing selections.

### Desktop (Dark & Light)

| Catalog — Desktop Dark | Catalog — Desktop Light |
| --- | --- |
| ![Catalog Desktop Dark](./screenshots/skate04-catalog-desktop-dark.png) | ![Catalog Desktop Light](./screenshots/skate04-catalog-desktop-light.png) |

### Filtered Catalog + Comparison Dock & Mobile Layout

| Filtered (`?surface=glass`) + Comparison Dock | Catalog — Mobile Dark (`390×844`) |
| --- | --- |
| ![Catalog Filtered Dock Dark](./screenshots/skate04-catalog-filtered-dock-dark.png) | ![Catalog Mobile Dark](./screenshots/skate04-catalog-mobile-dark.png) |

---

## 2. Product Details Redesign (SKATE-05)

### Before vs. After (Desktop Dark & Light)

| Before (Desktop Dark) | After (Desktop Dark) | After (Desktop Light) |
| --- | --- | --- |
| ![Before Detail Desktop Dark](./screenshots/before-detail-desktop-dark.png) | ![After Detail Desktop Dark](./screenshots/after-detail-desktop-dark.png) | ![After Detail Desktop Light](./screenshots/after-detail-desktop-light.png) |

### Mobile Details (Before Dark, After Dark & After Light)

| Before (Mobile Dark) | After (Mobile Dark) | After (Mobile Light) |
| --- | --- | --- |
| ![Before Detail Mobile Dark](./screenshots/before-detail-mobile-dark.png) | ![After Detail Mobile Dark](./screenshots/after-detail-mobile-dark.png) | ![After Detail Mobile Light](./screenshots/after-detail-mobile-light.png) |

### Variant Selection, Missing Data & Image Fallback States

- **Live variant switching**: Selecting a variant updates dimensions, thickness, pack quantity, colorway, compatible mice, SKU, and the shape-aware schematic diagram without mixing specifications across variants.
- **Honest evidence & fallback states**: Products with `material: null`, missing approved photography, or `independent-review-needed` coverage display `"Unknown"` / `"Not yet verified"`, shape-aware schematic diagrams, and `"Manufacturer specs only"` provenance badges without fabricating numerical scores.

| Colorway Variant Switch (Yellow Selected) | Long Name & 5 Variants (`Pulsar Type-G`) |
| --- | --- |
| ![Variant Yellow Dark](./screenshots/after-detail-variant-yellow-dark.png) | ![Long Name 5 Variants Dark](./screenshots/after-detail-longname-5variants-dark.png) |

| Unknown Material & Missing Image (`PMM Smoothies`) | Manufacturer Specs Only & Pills (`UWS CAPSULE Pink`) | Mouse-Specific Full-Size (`Corepad Skatez Pro`) |
| --- | --- | --- |
| ![Unknown Material Dark](./screenshots/after-detail-unknown-material-dark.png) | ![No Review Pills Dark](./screenshots/after-detail-no-review-pills-dark.png) | ![Mouse Specific Dark](./screenshots/after-detail-mouse-specific-dark.png) |

---

## 3. Side-by-Side Comparison Experience (SKATE-05)

### Before vs. After — 3-Product Comparison (Desktop Dark & Light)

| Before (Desktop Dark) | After (Desktop Dark) | After (Desktop Light) |
| --- | --- | --- |
| ![Before Compare Desktop Dark](./screenshots/before-compare-desktop-dark.png) | ![After Compare 3 Desktop Dark](./screenshots/after-compare-3-desktop-dark.png) | ![After Compare 3 Desktop Light](./screenshots/after-compare-3-desktop-light.png) |

### Mobile Comparison (Before Dark, After Dark & After Light)

| Before (Mobile Dark) | After (Mobile Dark) | After (Mobile Light) |
| --- | --- | --- |
| ![Before Compare Mobile Dark](./screenshots/before-compare-mobile-dark.png) | ![After Compare 3 Mobile Dark](./screenshots/after-compare-3-mobile-dark.png) | ![After Compare 3 Mobile Light](./screenshots/after-compare-3-mobile-light.png) |

### Interactive States: Differences-Only, Single/Invalid Slugs, Empty State & Searchable Picker

| Differences-Only Filter | Single Product + Invalid/Draft Slug Notice |
| --- | --- |
| ![Differences Only Dark](./screenshots/after-compare-diffs-only-dark.png) | ![Single Invalid Dark](./screenshots/after-compare-single-invalid-dark.png) |

| Empty State + Verified Starter Matchups | Searchable Skate Picker Drawer |
| --- | --- |
| ![Empty Compare Dark](./screenshots/after-compare-empty-dark.png) | ![Compare Picker Dark](./screenshots/after-compare-picker-dark.png) |
