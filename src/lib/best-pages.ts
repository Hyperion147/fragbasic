import { indiaPrice } from "@/lib/pricing/prices";
import type { BestPagePickInput } from "@/schemas/best-page";
import type { MouseSkate } from "@/types/accessory";
import type { Iem } from "@/types/iem";
import type { Mousepad } from "@/types/mousepad";

export type BestPagePickWithMousepad = BestPagePickInput & {
  mousepad: Mousepad;
};

export type BestPagePickWithIem = BestPagePickInput & {
  iem: Iem;
};

export type BestPagePickWithSkate = BestPagePickInput & {
  skate: MouseSkate;
};

const BUDGET_IEM_MIN_INR = 1000;
const BUDGET_IEM_MAX_INR = 5000;

/**
 * Resolves a best page's pick slugs against the public pad catalog, dropping
 * any pick whose pad no longer exists.
 */
export function getBestPagePicks(
  page: Pick<{ pickSlugs: BestPagePickInput[] }, "pickSlugs">,
  mousepads: readonly Mousepad[],
): BestPagePickWithMousepad[] {
  return page.pickSlugs
    .map((pick) => {
      const mousepad = mousepads.find((pad) => pad.slug === pick.slug);
      return mousepad
        ? { ...pick, bestFor: correctBestForCopy(pick.slug, pick.bestFor), mousepad }
        : null;
    })
    .filter((pick): pick is BestPagePickWithMousepad => Boolean(pick));
}

export function getBestPageIemPicks(
  page: Pick<{ slug?: string; pickSlugs: BestPagePickInput[] }, "slug" | "pickSlugs">,
  iems: readonly Iem[],
): BestPagePickWithIem[] {
  const picks = page.pickSlugs
    .map((pick) => {
      const iem = iems.find((entry) => entry.slug === pick.slug);
      return iem ? { ...pick, iem } : null;
    })
    .filter((pick): pick is BestPagePickWithIem => Boolean(pick));

  if (page.slug !== "budget-iems-india") return picks;

  return picks.filter((pick) => {
    const amount = indiaPrice(`iem/${pick.iem.slug}`, pick.iem.buying?.priceInr);
    return amount != null && amount >= BUDGET_IEM_MIN_INR && amount < BUDGET_IEM_MAX_INR;
  });
}

export function getBestPageSkatePicks(
  page: Pick<{ pickSlugs: BestPagePickInput[] }, "pickSlugs">,
  skates: readonly MouseSkate[],
): BestPagePickWithSkate[] {
  return page.pickSlugs
    .map((pick) => {
      const skate = skates.find((entry) => entry.slug === pick.slug);
      return skate ? { ...pick, skate } : null;
    })
    .filter((pick): pick is BestPagePickWithSkate => Boolean(pick));
}

function correctBestForCopy(slug: string, bestFor: string) {
  if (
    slug === "artisan-type-99-soft" &&
    /high-sens aimers or anyone who consistently overflicks/i.test(bestFor)
  ) {
    return "Low-sens aimers or anyone who consistently overflicks.";
  }
  return bestFor;
}
