import type { BestPagePickInput } from "@/schemas/best-page";
import type { Mousepad } from "@/types/mousepad";

export type BestPagePickWithMousepad = BestPagePickInput & {
  mousepad: Mousepad;
};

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

function correctBestForCopy(slug: string, bestFor: string) {
  if (
    slug === "artisan-type-99-soft" &&
    /high-sens aimers or anyone who consistently overflicks/i.test(bestFor)
  ) {
    return "Low-sens aimers or anyone who consistently overflicks.";
  }
  return bestFor;
}
