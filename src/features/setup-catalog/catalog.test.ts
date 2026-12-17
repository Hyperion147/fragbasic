import { describe, expect, it } from "vitest";
import { buildSetupCatalog, resolveSetupReviewGear, type SetupCategory, type SetupModel } from "./catalog";

const curated = { id: "iem:letshuoer-s12-pro", category: "iem" as const, brand: "LETSHUOER", model: "S12 Pro", source: "https://letshuoer.net/" };

describe("account setup catalog", () => {
  it("returns text-only entries in the supplied discovery order", () => {
    const second = { ...curated, id: "iem:another", model: "Another" };
    const catalog = buildSetupCatalog([curated, second], [], []);
    expect(Object.keys(catalog)).toEqual(["mouse", "keyboard", "monitor", "mousepad", "iem"]);
    expect(catalog.iem.map(item => item.id)).toEqual([curated.id, second.id]);
    expect(Object.keys(catalog.iem[0]).sort()).toEqual(["brand", "id", "model", "source"]);
  });

  it("keeps curated IDs on overlap and uses immutable record IDs for additional profiles", () => {
    const overlap = { id: "older", slug: "s12-pro", brand: "Letshuoer", name: "S12-PRO" };
    const extra = { id: "record", slug: "new-slug", brand: "Another", name: "Model" };
    const entries = buildSetupCatalog([curated], [], [overlap, extra]).iem;
    expect(entries.filter((entry) => entry.model === "S12 Pro")).toHaveLength(1);
    expect(entries.some((entry) => entry.id === "iem:review:older")).toBe(false);
    expect(entries.at(-1)).toEqual({ id: "iem:review:record", brand: "Another", model: "Model", source: "/iems/new-slug" });
  });

  it("excludes persisted review-derived rows from gear_models unless currently published", () => {
    const staleReview = { id: "mousepad:review:old-pad", category: "mousepad" as const, brand: "Old", model: "Pad", source: "/mousepads/old-pad" };
    const curatedPad = { id: "mousepad:curated-pad", category: "mousepad" as const, brand: "Curated", model: "Pad", source: "https://example.com/pad" };
    const entries = buildSetupCatalog([curatedPad, staleReview], [], []).mousepad;
    expect(entries.map((entry) => entry.id)).toEqual(["mousepad:curated-pad"]);
  });

  it("excludes mousepad/glasspad ID collisions across published and draft states without affecting curated or distinct pads", () => {
    const curatedPad = { id: "mousepad:curated-pad", category: "mousepad" as const, brand: "Curated", model: "Pad", source: "https://example.com/pad" };
    const pads = [
      { id: "both-published", slug: "cloth-pub", brand: "ClothBrand", name: "Cloth Pub", status: "published" as const },
      { id: "both-published", slug: "glass-pub", brand: "GlassBrand", name: "Glass Pub", status: "published" as const },
      { id: "pub-and-draft", slug: "cloth-live", brand: "ClothBrand", name: "Cloth Live", status: "published" as const },
      { id: "pub-and-draft", slug: "glass-draft", brand: "GlassBrand", name: "Glass Draft", status: "draft" as const },
      { id: "draft-only", slug: "draft-same-name", brand: "UniqueBrand", name: "Unique Model", status: "draft" as const },
      { id: "unique-live", slug: "unique-live", brand: "UniqueBrand", name: "Unique Model", status: "published" as const },
    ];
    const entries = buildSetupCatalog([curatedPad], pads, []).mousepad;
    expect(entries).toEqual([
      { id: "mousepad:curated-pad", brand: "Curated", model: "Pad", source: "https://example.com/pad" },
      { id: "mousepad:review:unique-live", brand: "UniqueBrand", model: "Unique Model", source: "/mousepads/unique-live" },
    ]);
  });

  it("refreshes brand, model, and review link for renamed published products while leaving curated gear unchanged", () => {
    const setup: { gear: Partial<Record<SetupCategory, SetupModel>> } = {
      gear: {
        mouse: { id: "mouse:sora-v3", brand: "Ninjutso", model: "Sora V3", source: "https://ninjutso.com" },
        mousepad: { id: "mousepad:review:pad-1", brand: "Old Brand", model: "Old Pad", source: "/mousepads/old-pad" },
        iem: { id: "iem:review:iem-1", brand: "Old Audio", model: "Old IEM", source: "/iems/old-iem" },
      },
    };

    resolveSetupReviewGear([setup], {
      cloth: [{ id: "pad-1", slug: "new-pad", brand: "New Brand", name: "New Pad", status: "published" }],
      glass: [],
      iems: [{ id: "iem-1", slug: "new-iem", brand: "New Audio", name: "New IEM", status: "published" }],
    });

    expect(setup.gear).toEqual({
      mouse: { id: "mouse:sora-v3", brand: "Ninjutso", model: "Sora V3", source: "https://ninjutso.com" },
      mousepad: { id: "mousepad:review:pad-1", brand: "New Brand", model: "New Pad", source: "/mousepads/new-pad" },
      iem: { id: "iem:review:iem-1", brand: "New Audio", model: "New IEM", source: "/iems/new-iem" },
    });
  });

  it("preserves historical brand and model and clears review link when a review is unpublished, deleted, or colliding", () => {
    const unavailable: { gear: Partial<Record<SetupCategory, SetupModel>> } = {
      gear: {
        mousepad: { id: "mousepad:review:draft-pad", brand: "Saved Pad Brand", model: "Saved Pad", source: "/mousepads/draft-pad" },
        iem: { id: "iem:review:deleted-iem", brand: "Saved IEM Brand", model: "Saved IEM", source: "/iems/deleted-iem" },
      },
    };
    const bothPublished: { gear: Partial<Record<SetupCategory, SetupModel>> } = {
      gear: {
        mousepad: { id: "mousepad:review:shared-pub", brand: "Historical Cloth", model: "Saved Cloth", source: "/mousepads/old-cloth" },
      },
    };
    const pubAndDraft: { gear: Partial<Record<SetupCategory, SetupModel>> } = {
      gear: {
        mousepad: { id: "mousepad:review:shared-mixed", brand: "Historical Glass", model: "Saved Glass", source: "/mousepads/old-glass" },
      },
    };

    resolveSetupReviewGear([unavailable, bothPublished, pubAndDraft], {
      cloth: [
        { id: "draft-pad", slug: "draft-pad", brand: "Renamed Draft", name: "Hidden Name", status: "draft" },
        { id: "shared-pub", slug: "cloth-pub", brand: "Cloth Co", name: "Cloth Live", status: "published" },
        { id: "shared-mixed", slug: "cloth-live", brand: "Cloth Co", name: "Cloth Live", status: "published" },
      ],
      glass: [
        { id: "shared-pub", slug: "glass-pub", brand: "Glass Co", name: "Glass Live", status: "published" },
        { id: "shared-mixed", slug: "glass-draft", brand: "Glass Co", name: "Glass Draft", status: "draft" },
      ],
      iems: [],
    });

    expect(unavailable.gear).toEqual({
      mousepad: { id: "mousepad:review:draft-pad", brand: "Saved Pad Brand", model: "Saved Pad", source: "" },
      iem: { id: "iem:review:deleted-iem", brand: "Saved IEM Brand", model: "Saved IEM", source: "" },
    });
    expect(bothPublished.gear.mousepad).toEqual({
      id: "mousepad:review:shared-pub",
      brand: "Historical Cloth",
      model: "Saved Cloth",
      source: "",
    });
    expect(pubAndDraft.gear.mousepad).toEqual({
      id: "mousepad:review:shared-mixed",
      brand: "Historical Glass",
      model: "Saved Glass",
      source: "",
    });
  });
});
