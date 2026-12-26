import type { MousepadComparison } from "@/types/comparison";

export type CuratedIemComparison = {
  slug: string;
  title: string;
  leftSlug: string;
  rightSlug: string;
  excerpt: string;
  tags: string[];
};

/**
 * High-demand glasspad matchups that reuse the published pad comparison UI.
 * CMS rows with the same slug still win. Product slugs were verified against
 * the live published catalog.
 */
export const curatedGlasspadComparisons: MousepadComparison[] = [
  {
    slug: "wallhack-sp-005-vs-razer-atlas",
    title: "Wallhack SP-005 vs Razer Atlas",
    leftSlug: "wallhack-sp-005",
    rightSlug: "razer-atlas",
    excerpt:
      "A speed-first uncoated glass benchmark compared with Razer's quieter micro-etched glasspad.",
    tags: ["Glass", "Speed", "Wallhack", "Razer"],
    status: "published",
  },
  {
    slug: "wallhack-sp-005-vs-tekkusai-singularity",
    title: "Wallhack SP-005 vs Tekkusai Singularity",
    leftSlug: "wallhack-sp-005",
    rightSlug: "tekkusai-singularity",
    excerpt:
      "Two fast glasspads compared by glide, stopping power, and how planted they feel in tracking FPS.",
    tags: ["Glass", "Speed", "Wallhack", "Tekkusai"],
    status: "published",
  },
  {
    slug: "razer-atlas-vs-asus-rog-moonstone-ace-l",
    title: "Razer Atlas vs ASUS ROG Moonstone Ace L",
    leftSlug: "razer-atlas",
    rightSlug: "asus-rog-moonstone-ace-l",
    excerpt:
      "Two mainstream glasspads compared by surface treatment, noise, stopping power, and everyday FPS control.",
    tags: ["Glass", "Control", "Razer", "ASUS"],
    status: "published",
  },
];

/**
 * High-demand FPS and budget IEM matchups. Product slugs were verified against
 * the live published IEM catalog.
 */
export const curatedIemComparisons: CuratedIemComparison[] = [
  {
    slug: "truthear-hexa-vs-simgot-supermix-4",
    title: "Truthear Hexa vs Simgot SuperMix 4",
    leftSlug: "truthear-hexa",
    rightSlug: "simgot-supermix-4",
    excerpt:
      "A neutral hybrid FPS pick compared with Simgot's quadbrid SuperMix 4 for imaging, clarity, and value.",
    tags: ["FPS", "Hybrid", "Truthear", "Simgot"],
  },
  {
    slug: "simgot-em6l-vs-simgot-supermix-4",
    title: "Simgot EM6L vs Simgot SuperMix 4",
    leftSlug: "simgot-em6l",
    rightSlug: "simgot-supermix-4",
    excerpt:
      "Simgot's popular hybrid EM6L compared with the newer SuperMix 4 for competitive imaging and tuning.",
    tags: ["FPS", "Simgot", "Hybrid"],
  },
  {
    slug: "truthear-gate-vs-tanchjim-bunny",
    title: "Truthear Gate vs Tanchjim Bunny",
    leftSlug: "truthear-gate",
    rightSlug: "tanchjim-bunny",
    excerpt:
      "Two budget IEMs compared for footsteps, comfort, and everyday FPS value.",
    tags: ["Budget", "FPS", "Truthear", "Tanchjim"],
  },
  {
    slug: "kefine-klean-vs-simgot-ew200",
    title: "Kefine Klean vs Simgot EW200",
    leftSlug: "kefine-klean",
    rightSlug: "simgot-ew200",
    excerpt:
      "A warm-neutral budget IEM compared with Simgot's brighter EW200 for imaging, fatigue, and FPS use.",
    tags: ["Budget", "FPS", "Kefine", "Simgot"],
  },
];

export function getCuratedGlasspadComparison(slug: string) {
  return curatedGlasspadComparisons.find((comparison) => comparison.slug === slug) ?? null;
}

export function getCuratedIemComparison(slug: string) {
  return curatedIemComparisons.find((comparison) => comparison.slug === slug) ?? null;
}

export function mergePublishedComparisons(
  published: readonly MousepadComparison[],
  reservedSlugs: readonly string[] = published.map((comparison) => comparison.slug),
): MousepadComparison[] {
  const reserved = new Set(reservedSlugs);
  return [
    ...published,
    ...curatedGlasspadComparisons.filter(
      (comparison) => !reserved.has(comparison.slug),
    ),
  ];
}
