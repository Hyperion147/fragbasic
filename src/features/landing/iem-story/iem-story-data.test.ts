import { describe, expect, it } from "vitest";
import { createEmptyIem } from "@/features/admin/empty-iem";
import type { Iem } from "@/types/iem";
import { buildIemParts, buildIemStory, shortDetail } from "./iem-story-data";

function iem(slug: string, fps: number, overrides: Partial<Iem> = {}): Iem {
  const empty = createEmptyIem() as Iem;
  return { ...empty, slug, brand: "Brand", name: slug, ratings: { ...empty.ratings, fps }, ...overrides };
}

describe("landing IEM story", () => {
  it("ranks by FPS score and takes its details from the first", () => {
    const list = [7, 9, 8, 6, 5, 4, 3].map((fps) => iem(`iem-${fps}`, fps));
    const story = buildIemStory(list)!;
    expect(story.top.map(({ fps }) => fps)).toEqual([9, 8, 7, 6, 5, 4]);
    expect(story.example).toBe("Brand iem-9");
    expect(story.total).toBe(7);
  });

  it("is left out when no IEM is published", () => {
    expect(buildIemStory([])).toBeUndefined();
  });

  it("drops details that are missing or too long for a label", () => {
    expect(shortDetail("Metal (swappable silver and gold tuning nozzles)")).toBe("Metal");
    expect(shortDetail("Not listed")).toBeUndefined();
    expect(shortDetail("")).toBeUndefined();
    expect(shortDetail("10 mm dual-cavity dynamic driver with DLC+PU composite diaphragm")).toBeUndefined();
  });

  it("does not say a fixed cable can be replaced", () => {
    const { specs, ratings } = createEmptyIem() as Iem;
    const cable = (detachableCable: boolean) =>
      buildIemParts({ specs: { ...specs, detachableCable }, ratings }).find(({ id }) => id === "cable")!.description;
    expect(cable(true)).toContain("replace");
    expect(cable(false)).not.toContain("replace");
  });
});
