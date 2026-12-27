import { describe, expect, it } from "vitest";
import { createEmptyIem } from "@/features/admin/empty-iem";
import type { Iem } from "@/types/iem";
import { buildIemStory } from "./iem-story-data";

function iem(slug: string, fps: number, overrides: Partial<Iem> = {}): Iem {
  const empty = createEmptyIem() as Iem;
  return { ...empty, slug, brand: "Brand", name: slug, ratings: { ...empty.ratings, fps }, ...overrides };
}

describe("landing IEM story", () => {
  it("ranks by FPS score", () => {
    const list = [7, 9, 8, 6, 5, 4, 3].map((fps) => iem(`iem-${fps}`, fps));
    const story = buildIemStory(list)!;
    expect(story.top.map(({ fps }) => fps)).toEqual([9, 8, 7, 6, 5, 4]);
    expect(story.total).toBe(7);
  });

  it("is left out when no IEM is published", () => {
    expect(buildIemStory([])).toBeUndefined();
  });

  it("counts the IEMs that mix driver types", () => {
    const types = ["single-dd", "dual-dd", "planar", "ba", "hybrid", "tribrid", "quadbrid"] as const;
    const story = buildIemStory(types.map((driverType) => iem(driverType, 5, { driverType })))!;
    expect(story.mixed).toBe(3);
  });
});
