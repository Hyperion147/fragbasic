import { describe, expect, it } from "vitest";
import {
  findCrossCatalogPadIdCollisions,
  findPadDependents,
  getAlternativeSlugs,
  type ReferenceCatalog,
} from "./reference-checks";

const catalog: ReferenceCatalog = {
  pads: [{ slug: "related", status: "published", data: { relatedAlternatives: { similarFeeling: ["target"], moreControl: [], moreSpeed: [] } } }],
  comparisons: [{ slug: "matchup", status: "published", data: { leftSlug: "target", rightSlug: "other" } }],
  bestPages: [{ slug: "best", status: "draft", data: { pickSlugs: [{ slug: "target" }] } }],
  guides: [{ slug: "guide", status: "published", data: { relatedPadSlugs: ["target"] } }],
};
describe("pad lifecycle dependencies", () => {
  it("blocks deleting or renaming a pad referenced by drafts or public records", () => {
    expect(findPadDependents(catalog, "target")).toEqual(["comparison:matchup", "best:best", "guide:guide", "pad:related"]);
  });
  it("requires published dependents to be updated before unpublishing", () => {
    expect(findPadDependents(catalog, "target", true)).toEqual(["comparison:matchup", "guide:guide", "pad:related"]);
  });
  it("does not block an unreferenced pad", () => expect(findPadDependents(catalog, "unreferenced")).toEqual([]));
  it("ignores IEM and skate best pages when checking pad dependents", () => {
    expect(findPadDependents({
      ...catalog,
      bestPages: [{ slug: "gaming-iems", status: "published", data: { productType: "iem", pickSlugs: [{ slug: "target" }] } }],
    }, "target")).toEqual(["comparison:matchup", "guide:guide", "pad:related"]);
  });
});


describe("health checks on malformed stored alternatives", () => {
  it.each([null, { relatedAlternatives: { similarFeeling: "not-an-array" } }, { relatedAlternatives: { notes: "target" } }])("does not crash or treat free text as a reference: %j", (data) => {
    expect(getAlternativeSlugs(data)).toEqual([]);
  });
});

describe("cross-catalog pad ID collision checks", () => {
  it("reports collisions across published and draft states without flagging unique IDs", () => {
    const mousepads = [
      { id: "shared-pub", slug: "cloth-pub", status: "published" },
      { id: "shared-mixed", slug: "cloth-live", status: "published" },
      { id: "shared-draft", slug: "cloth-draft", status: "draft" },
      { id: "cloth-only", slug: "cloth-only", status: "published" },
    ];
    const glasspads = [
      { id: "shared-pub", slug: "glass-pub", status: "published" },
      { id: "shared-mixed", slug: "glass-draft", status: "draft" },
      { id: "shared-draft", slug: "glass-draft-2", status: "draft" },
      { id: "glass-only", slug: "glass-only", status: "published" },
    ];

    expect(findCrossCatalogPadIdCollisions(mousepads, glasspads)).toEqual([
      { id: "shared-pub", mousepadSlug: "cloth-pub", glasspadSlug: "glass-pub" },
      { id: "shared-mixed", mousepadSlug: "cloth-live", glasspadSlug: "glass-draft" },
      { id: "shared-draft", mousepadSlug: "cloth-draft", glasspadSlug: "glass-draft-2" },
    ]);
  });
});
