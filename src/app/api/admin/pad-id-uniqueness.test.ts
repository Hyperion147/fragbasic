import { beforeEach, describe, expect, it, vi } from "vitest";
import { createEmptyGlasspad } from "@/features/admin/empty-glasspad";
import { createEmptyMousepad } from "@/features/admin/empty-mousepad";

const {
  requireAdmin,
  withCatalogTransaction,
  getMousepadById,
  getMousepadBySlug,
  insertMousepad,
  getGlasspadById,
  getGlasspadBySlug,
  insertGlasspad,
  findMissingPadSlugs,
  revalidateCatalog,
} = vi.hoisted(() => ({
  requireAdmin: vi.fn(),
  withCatalogTransaction: vi.fn(async (action: () => Promise<Response>) => action()),
  getMousepadById: vi.fn(),
  getMousepadBySlug: vi.fn(),
  insertMousepad: vi.fn(),
  getGlasspadById: vi.fn(),
  getGlasspadBySlug: vi.fn(),
  insertGlasspad: vi.fn(),
  findMissingPadSlugs: vi.fn(),
  revalidateCatalog: vi.fn(),
}));

vi.mock("@/db", () => ({ withCatalogTransaction }));
vi.mock("@/server/auth", () => ({ requireAdmin }));
vi.mock("@/server/mousepads/repo", () => ({
  getMousepadById,
  getMousepadBySlug,
  insertMousepad,
  listMousepads: vi.fn(),
}));
vi.mock("@/server/glasspads/repo", () => ({
  getGlasspadById,
  getGlasspadBySlug,
  insertGlasspad,
  listGlasspads: vi.fn(),
}));
vi.mock("@/server/references", () => ({ findMissingPadSlugs }));
vi.mock("@/server/catalog/revalidate", () => ({ revalidateCatalog }));

import { POST as postMousepad } from "./mousepads/route";
import { POST as postGlasspad } from "./glasspads/route";

function makeRequest(body: unknown) {
  return new Request("http://127.0.0.1/api/admin/pads", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("cross-table pad ID creation conflict enforcement", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    requireAdmin.mockResolvedValue({ user: { role: "admin" } });
    withCatalogTransaction.mockImplementation(async (action: () => Promise<Response>) => action());
    findMissingPadSlugs.mockResolvedValue([]);
    getMousepadById.mockResolvedValue(null);
    getMousepadBySlug.mockResolvedValue(null);
    getGlasspadById.mockResolvedValue(null);
    getGlasspadBySlug.mockResolvedValue(null);
  });

  const communityConsensus = {
    summary: "Synthetic test fixture for pad creation validation.",
    commonComparisons: [],
    strengths: ["Consistent surface"],
    weaknesses: ["Synthetic"],
  };

  it("rejects creating a mousepad whose ID already exists in glasspads", async () => {
    getGlasspadById.mockResolvedValue({ id: "shared-id", slug: "existing-glass", status: "draft" });
    const data = {
      ...createEmptyMousepad(),
      id: "shared-id",
      slug: "distinct-cloth-slug",
      brand: "ClothCo",
      name: "Cloth Model",
      communityConsensus,
    };

    const response = await postMousepad(makeRequest({ status: "published", data }));

    expect(withCatalogTransaction).toHaveBeenCalledTimes(1);
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: "Id already exists in the other pad catalog" });
    expect(insertMousepad).not.toHaveBeenCalled();
  });

  it("rejects creating a glasspad whose ID already exists in mousepads", async () => {
    getMousepadById.mockResolvedValue({ id: "shared-id", slug: "existing-cloth", status: "draft" });
    const data = {
      ...createEmptyGlasspad(),
      id: "shared-id",
      slug: "distinct-glass-slug",
      brand: "GlassCo",
      name: "Glass Model",
      communityConsensus,
    };

    const response = await postGlasspad(makeRequest({ status: "published", data }));

    expect(withCatalogTransaction).toHaveBeenCalledTimes(1);
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: "Id already exists in the other pad catalog" });
    expect(insertGlasspad).not.toHaveBeenCalled();
  });
});
