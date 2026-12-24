import { describe, expect, it } from "vitest";
import { iemFixture } from "../../../e2e/fixtures/iem";
import type { Iem } from "@/types/iem";
import { getSimilarIems } from "./similar";

function makeIem(overrides: Partial<Iem> & Pick<Iem, "slug" | "name">): Iem {
  return {
    ...(iemFixture as unknown as Iem),
    ...overrides,
    ratings: { ...(iemFixture.ratings as Iem["ratings"]), ...overrides.ratings },
  };
}

describe("getSimilarIems", () => {
  it("prefers matching signature, price band, and nearby FPS scores", () => {
    const source = makeIem({
      slug: "source",
      name: "Source",
      soundSignature: "mild-v",
      priceTier: "under-5000",
      ratings: { fps: 8.4 } as Iem["ratings"],
    });
    const close = makeIem({
      slug: "close",
      name: "Close",
      soundSignature: "mild-v",
      priceTier: "under-5000",
      ratings: { fps: 8.2 } as Iem["ratings"],
    });
    const far = makeIem({
      slug: "far",
      name: "Far",
      soundSignature: "bass-boosted",
      priceTier: "premium",
      ratings: { fps: 5.1 } as Iem["ratings"],
    });

    expect(getSimilarIems(source, [source, far, close], 2).map((iem) => iem.slug)).toEqual([
      "close",
      "far",
    ]);
  });
});
