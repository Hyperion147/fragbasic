import { describe, expect, it } from "vitest";
import { createEmptyMousepad } from "@/features/admin/empty-mousepad";
import { mousepadSchema } from "@/schemas/mousepad";
import {
  comparePads,
  getCompareFaqs,
  getMatchupBadges,
  formatResult,
  getBuyRecommendation,
} from "./compare";
import { FEEL_METRICS, getCalibratedFeel } from "./mousepads";

function pad(name: string, speed: number, control = 8, stoppingPower = 8) {
  const base = createEmptyMousepad();
  return mousepadSchema.parse({
    ...base,
    id: name,
    slug: name,
    brand: "Test",
    name,
    feel: { ...base.feel, speed, control, stoppingPower, microAdjustments: 8 },
    communityConsensus: {
      ...base.communityConsensus,
      summary: "Comparison fixture",
      strengths: ["Test"],
      weaknesses: ["Test"],
    },
  });
}

describe("mousepad comparison", () => {
  it.each([
    [8.8, "Tied"],
    [8.7, "Very similar"],
    [8.6, "Very similar"],
    [8.5, "Slight advantage"],
    [8.4, "Slight advantage"],
    [8.3, "Slight advantage"],
    [8.2, "Clear advantage"],
    [7.8, "Clear advantage"],
    [7.7, "Substantial advantage"],
    [5.2, "Substantial advantage"],
  ])("classifies 8.8 versus %s in either order", (speed, label) => {
    const a = pad("first", 8.8);
    const b = pad("second", speed);
    for (const pair of [
      [a, b],
      [b, a],
    ]) {
      const result = comparePads(pair).metric("speed");
      expect(result.label).toBe(label);
      expect(result.leader).toBe(speed >= 8.6 ? null : a);
    }
  });

  it("keeps ties in verdicts, buying advice and FAQs", () => {
    const a = pad("raiden", 8.8, 5.2, 5.4);
    const b = pad("neptune", 8.8, 5.6, 5.4);
    const comparison = comparePads([a, b]);
    expect(formatResult(comparison.metric("speed"))).toBe("Tied");
    expect(comparison.metric("stoppingPower").leader).toBeNull();
    expect(comparison.metric("tactical").label).toBe("Very similar");
    expect(getBuyRecommendation(comparison, a).join(" ")).not.toContain(
      "advantage in speed",
    );
    expect(getBuyRecommendation(comparison, b)).toContain(
      "Test neptune has a slight advantage in control.",
    );
    const answers = getCompareFaqs(a, b, comparison)
      .map(({ a }) => a)
      .join(" ");
    expect(answers).toContain("tied");
    expect(answers).toContain("8.8/10");
    expect(answers).toContain("Test neptune has a slight advantage in control");
  });

  it("avoids forced recommendations even for identical products", () => {
    const a = pad("same", 7);
    const result = comparePads([a, a]);
    for (const { key } of FEEL_METRICS)
      expect(result.metric(key).label).toBe("Tied");
    expect(result.metric("tactical").leader).toBeNull();
    expect(result.metric("versatility").leader).toBeNull();
  });

  it("distinguishes a small weighted gap from an exact tie", () => {
    const a = pad("first", 7, 8, 8.1);
    const b = pad("second", 7, 8, 8);
    const result = comparePads([a, b]);
    expect(result.metric("tactical")).toMatchObject({
      difference: 0.04,
      leader: null,
      label: "Very similar",
    });
    expect(result.metric("versatility").label).toBe("Tied");
    expect(result.metric("stoppingPower").top.map((row) => row.pad)).toEqual([
      a,
      b,
    ]);
  });

  it("acknowledges joint leaders and distinguishes a close third", () => {
    const a = pad("first", 8);
    const b = pad("second", 8);
    const c = pad("third", 7.9);
    const result = comparePads([a, c, b]).metric("speed");
    expect(result.label).toBe("Tied");
    expect(result.top.map((row) => row.pad)).toEqual([a, b]);
  });

  it("uses the selected family's scale for all metrics and preserves the inputs", () => {
    const glass = {
      ...pad("rin", 10, 8, 9),
      category: "glass" as const,
      surface: "glass" as const,
      softness: "hard" as const,
    };
    const cloth = pad("zero", 6.8, 8.2);
    const hybrid = { ...cloth, surface: "hybrid" as const };
    expect(comparePads([cloth, hybrid]).mode).toBe("native");
    expect(comparePads([glass, glass]).mode).toBe("native");
    expect(getMatchupBadges(glass, glass)).toEqual(["Glass", "Hard surface"]);
    for (const set of [
      [glass, cloth],
      [glass, hybrid],
      [glass, cloth, hybrid],
    ]) {
      const result = comparePads(set);
      expect(result.mode).toBe("universal");
      expect(result.metric("microAdjustments").leader).toBe(glass);
      expect(result.metric("stoppingPower").top.map((row) => row.pad)).toEqual(
        set.slice(1),
      );
      const feel = getCalibratedFeel(glass, "universal");
      expect(result.rows[0].scores).toMatchObject(feel);
      expect(result.rows[0].scores.tactical).toBeCloseTo(
        feel.control * 0.45 +
          feel.stoppingPower * 0.4 +
          feel.microAdjustments * 0.15,
      );
      expect(result.rows[0].scores.versatility).toBeCloseTo(
        feel.microAdjustments * 0.35 +
          feel.control * 0.25 +
          feel.speed * 0.25 +
          glass.environment.humidityResistance * 0.15,
      );
    }
    expect(glass.feel.stoppingPower).toBe(9);
  });
});
