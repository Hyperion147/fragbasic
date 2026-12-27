import type { Mousepad } from "@/types/mousepad";

/** A pad as lists and the compare tool show it. Lists send every pad to the browser, so long texts stay out. */
export type ListedPad = Omit<
  Mousepad,
  | "communityConsensus" | "personal" | "sources" | "relatedAlternatives" | "feelVariants"
  | "glassSurfaceFinishNotes" | "coatingDurability" | "includedAccessories" | "avoidIf" | "availability"
> & {
  communityConsensus: Pick<Mousepad["communityConsensus"], "summary">;
  availability: Pick<Mousepad["availability"], "global" | "india">;
};

export function toListedPad(pad: Mousepad): ListedPad {
  return {
    id: pad.id, slug: pad.slug, brand: pad.brand, name: pad.name, series: pad.series,
    category: pad.category, surface: pad.surface, glassSurfaceFinish: pad.glassSurfaceFinish,
    base: pad.base, softness: pad.softness, sizes: pad.sizes, feel: pad.feel, environment: pad.environment,
    texture: pad.texture, recommendedFor: pad.recommendedFor, price: pad.price, images: pad.images, visuals: pad.visuals,
    communityConsensus: { summary: pad.communityConsensus.summary },
    availability: { global: pad.availability.global, india: pad.availability.india },
  };
}
