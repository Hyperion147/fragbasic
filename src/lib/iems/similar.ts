import type { Iem } from "@/types/iem";

function similarScore(source: Iem, candidate: Iem) {
  const signatureMatch = candidate.soundSignature === source.soundSignature ? 4 : 0;
  const priceMatch = candidate.priceTier === source.priceTier ? 3 : 0;
  const fpsGap = Math.abs(candidate.ratings.fps - source.ratings.fps);
  const fpsScore = Math.max(0, 3 - fpsGap);
  const imagingGap = Math.abs(candidate.ratings.imaging - source.ratings.imaging);
  return signatureMatch + priceMatch + fpsScore + Math.max(0, 1 - imagingGap);
}

/** Rank published IEMs by tuning, FPS score, and price band. */
export function getSimilarIems(source: Iem, catalog: readonly Iem[], limit = 4): Iem[] {
  return catalog
    .filter((iem) => iem.slug !== source.slug)
    .map((iem) => ({ iem, score: similarScore(source, iem) }))
    .sort(
      (left, right) =>
        right.score - left.score ||
        right.iem.ratings.fps - left.iem.ratings.fps ||
        left.iem.slug.localeCompare(right.iem.slug),
    )
    .slice(0, limit)
    .map((entry) => entry.iem);
}
