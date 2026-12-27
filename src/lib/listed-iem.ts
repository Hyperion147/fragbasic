import type { Iem } from "@/types/iem";

/** An IEM as lists show it. Lists send every IEM to the browser, so reviews and graph data stay out. */
export type ListedIem = Omit<
  Iem,
  "soundProfile" | "officialReview" | "frequencyGraph" | "bestFor" | "pros" | "cons" | "avoidIf" | "sources" | "specs" | "buying"
> & {
  specs: Pick<Iem["specs"], "detachableCable">;
  buying: Pick<Iem["buying"], "priceInr" | "priceUsd">;
};

export function toListedIem(iem: Iem): ListedIem {
  return {
    id: iem.id, slug: iem.slug, brand: iem.brand, name: iem.name, shortName: iem.shortName, subtitle: iem.subtitle,
    driverType: iem.driverType, soundSignature: iem.soundSignature, priceTier: iem.priceTier,
    communitySummary: iem.communitySummary, ratings: iem.ratings, tags: iem.tags, images: iem.images, updatedAt: iem.updatedAt,
    specs: { detachableCable: iem.specs.detachableCable },
    buying: { priceInr: iem.buying.priceInr, priceUsd: iem.buying.priceUsd },
  };
}
