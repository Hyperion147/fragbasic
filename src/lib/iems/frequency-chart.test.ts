import { expect, it } from "vitest";
import { buildFrequencyPath, formatFrequencyTick, frequencyX, frequencyY } from "./frequency-chart";

const scale = {
  minHz: 10, maxHz: 1000, minDb: -10, maxDb: 10,
  left: 5, top: 2, chartWidth: 100, chartHeight: 40,
};

it("positions frequencies logarithmically and clamps samples to the chart", () => {
  expect(frequencyX(100, scale)).toBe(55);
  expect(frequencyX(0, scale)).toBe(5);
  expect(frequencyX(2000, scale)).toBe(105);
  expect(frequencyY(20, scale)).toBe(2);
  expect(frequencyY(-20, scale)).toBe(42);
  expect([500, 1000, 2500].map(formatFrequencyTick)).toEqual(["500", "1k", "2.5k"]);
});

it("draws empty, single-point and smoothed frequency traces", () => {
  const first = { hz: 10, db: -10 };
  expect(buildFrequencyPath([], scale)).toBe("");
  expect(buildFrequencyPath([first], scale)).toBe("M 5.0 42.0");
  expect(buildFrequencyPath([first, { hz: 1000, db: 10 }], scale)).toBe(
    "M 5.0 42.0 C 23.0 34.8, 87.0 9.2, 105.0 2.0",
  );
});
