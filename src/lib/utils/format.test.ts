import { describe, expect, it } from "vitest";
import { formatFeelLabel } from "../mousepads/calibration";
import { formatControlPhrase, formatValue } from "./format";

describe("formatValue", () => {
  it("uses official game labels instead of naive title case", () => {
    expect(formatValue("cs2")).toBe("CS2");
    expect(formatValue("general-fps")).toBe("General FPS");
    expect(formatValue("apex")).toBe("Apex Legends");
    expect(formatValue("valorant")).toBe("VALORANT");
  });
});

describe("formatControlPhrase", () => {
  it("does not append control when the feel label already includes it", () => {
    expect(formatControlPhrase("Controlled")).toBe("Controlled");
    expect(formatControlPhrase("Light control")).toBe("Light control");
    expect(formatControlPhrase("Balanced")).toBe("Balanced control");
  });

  it("does not duplicate control after a feel label that already names it", () => {
    expect(formatControlPhrase(formatFeelLabel(4, "control"))).toBe("Light control");
    expect(formatControlPhrase(formatFeelLabel(7, "control"))).toBe("Controlled");
    expect(formatControlPhrase(formatFeelLabel(5, "control"))).toBe("Balanced control");
  });
});
