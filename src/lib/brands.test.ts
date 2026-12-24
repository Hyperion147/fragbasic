import { describe, expect, it } from "vitest";
import { getBrandName, getBrandSlug } from "./brands";
import { getMousepadFullName } from "./mousepads";
import type { Mousepad } from "@/types/mousepad";

describe("brand display names", () => {
  it("renders ESPTiger as Esports Tiger", () => {
    expect(getBrandSlug("ESPTiger")).toBe("esports-tiger");
    expect(getBrandName("ESPTiger")).toBe("Esports Tiger");
    expect(getBrandName("Esports Tiger")).toBe("Esports Tiger");
    expect(
      getMousepadFullName({ brand: "ESPTiger", name: "Wu Xiang" } as Mousepad),
    ).toBe("Esports Tiger Wu Xiang");
  });
});
