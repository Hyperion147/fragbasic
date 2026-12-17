import { beforeEach, describe, expect, it, vi } from "vitest";
import { createEmptyGlasspad } from "@/features/admin/empty-glasspad";
import { createEmptyMousepad } from "@/features/admin/empty-mousepad";
import { iemFixture } from "../../../../e2e/fixtures/iem";
import { iemSchema } from "@/schemas/iem";
import { mousepadSchema } from "@/schemas/mousepad";

const {
  requireAdmin,
  withCatalogTransaction,
  getMousepadById,
  getMousepadBySlug,
  insertMousepad,
  deleteMousepad,
  getGlasspadById,
  getGlasspadBySlug,
  insertGlasspad,
  deleteGlasspad,
  getIemById,
  getIemBySlug,
  insertIem,
  findMissingPadSlugs,
  getPadDependents,
  hasPersistedReviewGearModel,
  hasSavedSetupItemsForGearModel,
  revalidateCatalog,
} = vi.hoisted(() => ({
  requireAdmin: vi.fn(),
  withCatalogTransaction: vi.fn(async (action: () => Promise<Response>) => action()),
  getMousepadById: vi.fn(),
  getMousepadBySlug: vi.fn(),
  insertMousepad: vi.fn(),
  deleteMousepad: vi.fn(),
  getGlasspadById: vi.fn(),
  getGlasspadBySlug: vi.fn(),
  insertGlasspad: vi.fn(),
  deleteGlasspad: vi.fn(),
  getIemById: vi.fn(),
  getIemBySlug: vi.fn(),
  insertIem: vi.fn(),
  findMissingPadSlugs: vi.fn(),
  getPadDependents: vi.fn(),
  hasPersistedReviewGearModel: vi.fn(),
  hasSavedSetupItemsForGearModel: vi.fn(),
  revalidateCatalog: vi.fn(),
}));

vi.mock("@/db", () => ({ withCatalogTransaction }));
vi.mock("@/server/auth", () => ({ requireAdmin }));
vi.mock("@/server/mousepads/repo", () => ({
  getMousepadById,
  getMousepadBySlug,
  insertMousepad,
  deleteMousepad,
  listMousepads: vi.fn(),
}));
vi.mock("@/server/glasspads/repo", () => ({
  getGlasspadById,
  getGlasspadBySlug,
  insertGlasspad,
  deleteGlasspad,
  listGlasspads: vi.fn(),
}));
vi.mock("@/server/iems/repo", () => ({
  getIemById,
  getIemBySlug,
  insertIem,
  listIems: vi.fn(),
}));
vi.mock("@/server/references", () => ({
  findMissingPadSlugs,
  getPadDependents,
  hasPersistedReviewGearModel,
  hasSavedSetupItemsForGearModel,
}));
vi.mock("@/server/catalog/revalidate", () => ({ revalidateCatalog }));

import { POST as postMousepad } from "./mousepads/route";
import { DELETE as deleteMousepadRoute } from "./mousepads/[id]/route";
import { POST as postGlasspad } from "./glasspads/route";
import { DELETE as deleteGlasspadRoute } from "./glasspads/[id]/route";
import { POST as postIem } from "./iems/route";

function makeRequest(body?: unknown, method = "POST") {
  return new Request("http://127.0.0.1/api/admin/catalog", {
    method,
    headers: body ? { "content-type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
}

const communityConsensus = {
  summary: "Synthetic test fixture for catalog identity validation.",
  commonComparisons: [],
  strengths: ["Consistent surface"],
  weaknesses: ["Synthetic"],
};

function makeClothFixture(id: string, slug: string) {
  return mousepadSchema.parse({
    ...createEmptyMousepad(),
    id,
    slug,
    brand: "ClothCo",
    name: "Cloth Model",
    communityConsensus,
  });
}

function makeGlassFixture(id: string, slug: string) {
  return mousepadSchema.parse({
    ...createEmptyGlasspad(),
    id,
    slug,
    brand: "GlassCo",
    name: "Glass Model",
    communityConsensus,
  });
}

function makeIemFixture(id: string, slug: string) {
  return iemSchema.parse({
    ...iemFixture,
    id,
    slug,
    brand: "AudioCo",
    name: "Audio Model",
  });
}

describe("catalog review-derived identity guards", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    requireAdmin.mockResolvedValue({ user: { role: "admin" } });
    withCatalogTransaction.mockImplementation(async (action: () => Promise<Response>) => action());
    findMissingPadSlugs.mockResolvedValue([]);
    getPadDependents.mockResolvedValue([]);
    hasPersistedReviewGearModel.mockResolvedValue(false);
    hasSavedSetupItemsForGearModel.mockResolvedValue(false);
    getMousepadById.mockResolvedValue(null);
    getMousepadBySlug.mockResolvedValue(null);
    getGlasspadById.mockResolvedValue(null);
    getGlasspadBySlug.mockResolvedValue(null);
    getIemById.mockResolvedValue(null);
    getIemBySlug.mockResolvedValue(null);
  });

  it("rejects creating a mousepad or glasspad whose ID already exists in the other pad catalog", async () => {
    getGlasspadById.mockResolvedValue({ id: "shared-id", slug: "existing-glass", status: "draft" });
    const clothResponse = await postMousepad(
      makeRequest({ status: "published", data: makeClothFixture("shared-id", "distinct-cloth-slug") }),
    );
    expect(withCatalogTransaction).toHaveBeenCalledTimes(1);
    expect(clothResponse.status).toBe(409);
    expect(await clothResponse.json()).toEqual({ error: "Id already exists in the other pad catalog" });
    expect(insertMousepad).not.toHaveBeenCalled();

    getGlasspadById.mockResolvedValue(null);
    getMousepadById.mockResolvedValue({ id: "shared-id", slug: "existing-cloth", status: "draft" });
    const glassResponse = await postGlasspad(
      makeRequest({ status: "published", data: makeGlassFixture("shared-id", "distinct-glass-slug") }),
    );
    expect(withCatalogTransaction).toHaveBeenCalledTimes(2);
    expect(glassResponse.status).toBe(409);
    expect(await glassResponse.json()).toEqual({ error: "Id already exists in the other pad catalog" });
    expect(insertGlasspad).not.toHaveBeenCalled();
  });

  it("rejects creating a mousepad, glasspad, or IEM when its historical gear_models ID already exists", async () => {
    hasPersistedReviewGearModel.mockResolvedValue(true);

    const clothResponse = await postMousepad(
      makeRequest({ status: "published", data: makeClothFixture("old-pad", "new-cloth-slug") }),
    );
    expect(clothResponse.status).toBe(409);
    expect(await clothResponse.json()).toEqual({
      error: "Id is already used by a saved setup gear record; choose a new id",
    });
    expect(hasPersistedReviewGearModel).toHaveBeenCalledWith("mousepad", "old-pad");
    expect(insertMousepad).not.toHaveBeenCalled();

    const glassResponse = await postGlasspad(
      makeRequest({ status: "published", data: makeGlassFixture("old-pad", "new-glass-slug") }),
    );
    expect(glassResponse.status).toBe(409);
    expect(await glassResponse.json()).toEqual({
      error: "Id is already used by a saved setup gear record; choose a new id",
    });
    expect(hasPersistedReviewGearModel).toHaveBeenCalledWith("mousepad", "old-pad");
    expect(insertGlasspad).not.toHaveBeenCalled();

    const iemResponse = await postIem(
      makeRequest({ status: "published", data: makeIemFixture("old-iem", "new-iem-slug") }),
    );
    expect(iemResponse.status).toBe(409);
    expect(await iemResponse.json()).toEqual({
      error: "Id is already used by a saved setup gear record; choose a new id",
    });
    expect(hasPersistedReviewGearModel).toHaveBeenCalledWith("iem", "old-iem");
    expect(insertIem).not.toHaveBeenCalled();
  });

  it("rejects deleting either side of a colliding pad ID referenced by saved setups while allowing non-colliding deletion", async () => {
    getMousepadById.mockResolvedValue({ id: "colliding-id", slug: "cloth-col" });
    getGlasspadById.mockResolvedValue({ id: "colliding-id", slug: "glass-col" });
    hasSavedSetupItemsForGearModel.mockResolvedValue(true);

    const clothDelete = await deleteMousepadRoute(makeRequest(undefined, "DELETE"), {
      params: Promise.resolve({ id: "colliding-id" }),
    });
    expect(clothDelete.status).toBe(409);
    expect(deleteMousepad).not.toHaveBeenCalled();

    const glassDelete = await deleteGlasspadRoute(makeRequest(undefined, "DELETE"), {
      params: Promise.resolve({ id: "colliding-id" }),
    });
    expect(glassDelete.status).toBe(409);
    expect(deleteGlasspad).not.toHaveBeenCalled();

    // Ordinary non-colliding deletion succeeds even when saved setup items reference it.
    getGlasspadById.mockResolvedValue(null);
    deleteMousepad.mockResolvedValue({ id: "colliding-id", slug: "cloth-col" });
    const ordinaryDelete = await deleteMousepadRoute(makeRequest(undefined, "DELETE"), {
      params: Promise.resolve({ id: "colliding-id" }),
    });
    expect(ordinaryDelete.status).toBe(200);
    expect(deleteMousepad).toHaveBeenCalledWith("colliding-id");
  });

  it("preserves ordinary creation for eligible non-conflicting products", async () => {
    const cloth = makeClothFixture("fresh-cloth", "fresh-cloth");
    const glass = makeGlassFixture("fresh-glass", "fresh-glass");
    const iem = makeIemFixture("fresh-iem", "fresh-iem");
    insertMousepad.mockResolvedValue({ id: cloth.id, slug: cloth.slug });
    insertGlasspad.mockResolvedValue({ id: glass.id, slug: glass.slug });
    insertIem.mockResolvedValue({ id: iem.id, slug: iem.slug });

    expect((await postMousepad(makeRequest({ status: "published", data: cloth }))).status).toBe(201);
    expect((await postGlasspad(makeRequest({ status: "published", data: glass }))).status).toBe(201);
    expect((await postIem(makeRequest({ status: "published", data: iem }))).status).toBe(201);
  });
});
