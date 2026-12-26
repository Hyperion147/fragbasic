import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  getMousepadChartColors,
  MOUSEPAD_GRAPH_COLOR,
  MOUSEPAD_SERIES_COLORS,
} from "./visuals";

describe("getMousepadChartColors", () => {
  it("keeps violet for single-pad charts and the first compared pad", () => {
    expect(getMousepadChartColors().stroke).toBe(MOUSEPAD_GRAPH_COLOR);
    expect(getMousepadChartColors(0)).toEqual(getMousepadChartColors());
  });

  it("gives each pad in a three-pad comparison its own color", () => {
    const strokes = [0, 1, 2].map((index) => getMousepadChartColors(index).stroke);
    expect(new Set(strokes).size).toBe(3);
  });

  it("uses one color for a pad's shape, outline, and legend", () => {
    for (const index of [0, 1, 2]) {
      const { solid, fill, stroke } = getMousepadChartColors(index);
      expect([fill, stroke]).toEqual([solid, solid]);
    }
  });

  it("only references design tokens that exist in the stylesheet", () => {
    const css = readFileSync(new URL("../../app/globals.css", import.meta.url), "utf8");
    const tokens = MOUSEPAD_SERIES_COLORS.flatMap(
      (color) => color.match(/^var\((--[\w-]+)\)$/)?.[1] ?? [],
    );
    expect(tokens).toHaveLength(2);
    for (const token of tokens) expect(css).toContain(`${token}:`);
  });
});
