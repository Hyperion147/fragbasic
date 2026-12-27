import { describe, expect, it } from "vitest";
import { createEmptyMousepad } from "@/features/admin/empty-mousepad";
import { feels, findMousepads, games, readFinderPreferences } from "@/lib/mousepads/finder";
import type { Mousepad } from "@/types/mousepad";
import { heroBudgets, heroChoiceKey } from "./hero-choice";
import { buildPadHero } from "./pad-hero-data";
import { placeStacks, project } from "./stack-geometry";

function pad(slug: string, overrides: Partial<Mousepad> = {}): Mousepad {
  return { ...createEmptyMousepad(), slug, name: slug, ...overrides };
}

const feel = (speed: number) => ({ ...createEmptyMousepad().feel, speed });

const pads = [
  pad("quick-control", { category: "control", feel: feel(4), price: { inr: 2500 } }),
  pad("mud", { category: "mud", feel: feel(2), price: { inr: 5000 } }),
  pad("middle", { category: "balanced-control", feel: feel(5), price: { inr: 6000 } }),
  pad("fast", { category: "speed", feel: feel(9), price: { inr: 9000 } }),
  pad("glass", { category: "glass", surface: "glass", feel: feel(10), price: {} }),
];

describe("landing hero data", () => {
  it("puts every pad in one stack, slowest first, and keeps empty stacks", () => {
    const { stacks, total } = buildPadHero(pads);
    expect(stacks.map(({ id, pads: stacked }) => [id, stacked.map(({ slug }) => slug)])).toEqual([
      ["control", ["mud", "quick-control"]],
      ["balanced-control", ["middle"]],
      ["balanced-speed", []],
      ["speed", ["fast"]],
      ["glass", ["glass"]],
    ]);
    expect(total).toBe(5);
  });

  it("gives the same answer as the finder for every choice on offer", () => {
    const { answers, matches } = buildPadHero(pads);
    for (const feelValue of Object.keys(feels)) {
      for (const game of ["", ...Object.keys(games)]) {
        for (const budget of heroBudgets) {
          const choice = { feel: feelValue, game, budget };
          const expected = findMousepads(pads, readFinderPreferences(choice)).matches;
          expect(answers[heroChoiceKey(choice)]).toEqual(expected.map(({ pad: { slug } }) => slug));
          for (const { pad: { slug }, feel: { speed, control, stoppingPower } } of expected) {
            expect(matches[slug]).toMatchObject({ slug, speed, control, stoppingPower });
          }
        }
      }
    }
    expect(answers["control||3000"]).toEqual(["quick-control"]);
  });

  it("does not present an unlisted base or price as known", () => {
    const { matches } = buildPadHero([pad("bare", { base: "unknown", softness: "unknown", price: {}, sizes: [] })]);
    expect(matches.bare).toMatchObject({ base: "Not listed", price: undefined, thickness: undefined });
  });
});

describe("stack geometry", () => {
  it("keeps the tallest stack within its height however many pads there are", () => {
    const many = Array.from({ length: 200 }, (_, index) => pad(`glass-${index}`, { category: "glass", surface: "glass" }));
    const glass = placeStacks(buildPadHero(many).stacks).at(-1)!;
    const top = glass.pads.at(-1)!;
    expect(glass.pads).toHaveLength(200);
    expect(top.z + top.height).toBeLessThanOrEqual(198);
  });

  it("projects to one decimal, so the server and the browser draw the same thing", () => {
    expect(project(1, 0, 0)).toEqual([0.9, 0.5]);
  });
});
