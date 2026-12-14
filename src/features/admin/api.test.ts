import { afterEach, describe, expect, it, vi } from "vitest";

import { AdminApiError, fetchAdminMe, fetchAdminMousepads } from "./api";
import { fetchAdminAccessories } from "./accessory";
import { fetchAdminComparisons } from "./editorial";
import { fetchAdminGlasspads } from "./glasspad";
import { fetchAdminIems } from "./iem";

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
});

describe("CMS client error handling", () => {
  it("throws AdminApiError with HTTP status for admin session and mousepad calls", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 }),
    );

    await expect(fetchAdminMe()).rejects.toMatchObject({
      name: "Error",
      status: 401,
      message: "Unauthorized",
    });

    await expect(fetchAdminMousepads()).rejects.toBeInstanceOf(AdminApiError);
  });

  it.each([
    ["glasspads", fetchAdminGlasspads],
    ["iems", fetchAdminIems],
    ["accessories", fetchAdminAccessories],
    ["comparisons", fetchAdminComparisons],
  ])("throws plain Error (not AdminApiError) on 401 for %s", async (_label, fetcher) => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 }),
    );

    let caught: unknown;
    try {
      await fetcher();
    } catch (error) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(Error);
    expect(caught).not.toBeInstanceOf(AdminApiError);
    expect((caught as Error).message).toBe("Unauthorized");
  });

  it("falls back to statusText on non-JSON errors and propagates network failures", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response("Bad Gateway", { status: 502, statusText: "Bad Gateway" }),
    );

    await expect(fetchAdminGlasspads()).rejects.toThrow("Bad Gateway");

    globalThis.fetch = vi.fn().mockRejectedValue(new TypeError("Network error"));
    await expect(fetchAdminIems()).rejects.toThrow("Network error");
  });

  it("returns parsed JSON payloads on success", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ glasspads: [] }), { status: 200 }),
    );

    expect(await fetchAdminGlasspads()).toEqual({ glasspads: [] });
  });
});
