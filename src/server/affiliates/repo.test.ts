import { beforeEach, describe, expect, it, vi } from "vitest";

const { select, insert } = vi.hoisted(() => ({
  select: vi.fn(),
  insert: vi.fn(),
}));

vi.mock("@/db", () => ({
  db: { select, insert },
}));

import {
  getActiveAffiliateOfferById,
  getClickSummary,
  insertOutboundClick,
  isMissingRelationError,
  listActiveOffersByType,
  listActiveOffersForProduct,
  listAffiliateOffers,
} from "./repo";

function missingRelationError() {
  return Object.assign(new Error('relation "affiliate_offers" does not exist'), { code: "42P01" });
}

function wrappedMissingRelationError() {
  return Object.assign(new Error("Failed query"), { cause: { code: "42P01" } });
}

function rejectingQuery(error: unknown) {
  const builder: Record<string, unknown> = {};
  const chain = () => builder;
  for (const method of ["from", "where", "orderBy", "limit", "groupBy"]) {
    builder[method] = chain;
  }
  builder.then = (onFulfilled: unknown, onRejected: (reason: unknown) => unknown) =>
    Promise.reject(error).then(onFulfilled as never, onRejected);
  return builder;
}

describe("affiliate missing-relation fallback", () => {
  beforeEach(() => {
    select.mockReset();
    insert.mockReset();
  });

  it("detects Postgres 42P01 on the error and on a wrapped Drizzle cause", () => {
    expect(isMissingRelationError(missingRelationError())).toBe(true);
    expect(isMissingRelationError(wrappedMissingRelationError())).toBe(true);
    expect(isMissingRelationError({ cause: { cause: { code: "42P01" } } })).toBe(true);
    expect(isMissingRelationError({ code: "23505" })).toBe(false);
    expect(isMissingRelationError(new Error("connection refused"))).toBe(false);
  });

  it("returns empty public offer results when affiliate tables are missing", async () => {
    select.mockImplementation(() => rejectingQuery(wrappedMissingRelationError()));

    await expect(listActiveOffersForProduct("skate", "corepad-skatez-pro")).resolves.toEqual([]);
    await expect(listActiveOffersByType("mousepad")).resolves.toEqual({});
    await expect(getActiveAffiliateOfferById("11111111-1111-4111-8111-111111111111")).resolves.toBeNull();
    await expect(listAffiliateOffers()).resolves.toEqual([]);
    await expect(getClickSummary()).resolves.toMatchObject({
      totals: { "7d": 0, "30d": 0, all: 0 },
    });
  });

  it("swallows click inserts when outbound_clicks is missing and rethrows other errors", async () => {
    insert.mockReturnValue({
      values: () => Promise.reject(missingRelationError()),
    });
    await expect(
      insertOutboundClick({
        offerId: "11111111-1111-4111-8111-111111111111",
        productType: "mousepad",
        productSlug: "test-pad",
        storeName: "Headphone Zone",
        country: "IN",
        sourcePath: "/mousepads/test-pad",
      }),
    ).resolves.toBeUndefined();

    select.mockImplementation(() => rejectingQuery(new Error("connection refused")));
    await expect(listActiveOffersForProduct("iem", "test-iem")).rejects.toThrow("connection refused");
  });
});
