import { cache } from "react";

import {
  getCuratedGlasspadComparison,
  mergePublishedComparisons,
} from "@/lib/curated-comparisons";
import * as repo from "@/server/comparisons/repo";
import type { Mousepad } from "@/types/mousepad";
import type { MousepadComparison } from "@/types/comparison";
import { getPublicPadBySlug } from "./pads";

export type PublicComparisonPageData = {
  comparison: MousepadComparison;
  left: Mousepad;
  right: Mousepad;
};

function toPublicComparison(
  row: Awaited<ReturnType<typeof repo.listComparisons>>[number],
): MousepadComparison {
  return {
    ...row.data,
    status: row.status,
  };
}

/**
 * Public comparison reads. Draft rows stay in the CMS and are never exposed.
 * Curated glasspad matchups fill in when the CMS has no published row.
 */
export const getPublicComparisons = cache(
  async (): Promise<MousepadComparison[]> => {
    const rows = await repo.listComparisons();
    return mergePublishedComparisons(
      rows
        .filter((row) => row.status === "published")
        .map(toPublicComparison),
      rows.map((row) => row.slug),
    );
  },
);

export const getPublicComparisonBySlug = cache(
  async (slug: string): Promise<MousepadComparison | null> => {
    const row = await repo.getComparisonBySlug(slug);
    if (row?.status === "published") return toPublicComparison(row);
    if (row?.status === "draft") return null;
    return getCuratedGlasspadComparison(slug);
  },
);

export async function getPublicComparisonSlugs(): Promise<string[]> {
  return (await getPublicComparisons()).map((comparison) => comparison.slug);
}

/**
 * Resolves a comparison page against the public pad and comparison readers.
 */
export const getPublicComparisonPageData = cache(
  async (slug: string): Promise<PublicComparisonPageData | null> => {
    const comparison = await getPublicComparisonBySlug(slug);

    if (!comparison) {
      return null;
    }

    const [left, right] = await Promise.all([
      getPublicPadBySlug(comparison.leftSlug),
      getPublicPadBySlug(comparison.rightSlug),
    ]);

    if (!left || !right) {
      return null;
    }

    return {
      comparison,
      left,
      right,
    };
  },
);
