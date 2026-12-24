import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/server/affiliates/repo", () => ({
  getActiveAffiliateOfferById: vi.fn(),
  insertOutboundClick: vi.fn(),
}));

import { getActiveAffiliateOfferById, insertOutboundClick } from "@/server/affiliates/repo";
import { GET } from "./route";

const offerId = "11111111-1111-4111-8111-111111111111";

function request(path: string, headers?: HeadersInit) {
  return new Request(`https://fragbasic.fun${path}`, { headers });
}

describe("GET /go/[offerId]", () => {
  beforeEach(() => {
    vi.mocked(getActiveAffiliateOfferById).mockReset();
    vi.mocked(insertOutboundClick).mockReset();
  });

  it("returns 404 for missing, inactive, or malformed offers", async () => {
    vi.mocked(getActiveAffiliateOfferById).mockResolvedValue(null as never);
    expect((await GET(request("/go/not-a-uuid"), { params: Promise.resolve({ offerId: "not-a-uuid" }) })).status).toBe(404);
    expect((await GET(request(`/go/${offerId}`), { params: Promise.resolve({ offerId }) })).status).toBe(404);
  });

  it("rejects non-https destinations", async () => {
    vi.mocked(getActiveAffiliateOfferById).mockResolvedValue({
      id: offerId,
      productType: "mousepad",
      productSlug: "test-pad",
      region: "IN",
      storeName: "Headphone Zone",
      affiliateUrl: "javascript:alert(1)",
      couponCode: null,
      priceAmount: null,
      currency: null,
      priority: 100,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    const response = await GET(request(`/go/${offerId}`), { params: Promise.resolve({ offerId }) });
    expect(response.status).toBe(404);
    expect(insertOutboundClick).not.toHaveBeenCalled();
  });

  it("logs the click and redirects to the https offer", async () => {
    vi.mocked(getActiveAffiliateOfferById).mockResolvedValue({
      id: offerId,
      productType: "mousepad",
      productSlug: "test-pad",
      region: "IN",
      storeName: "Headphone Zone",
      affiliateUrl: "https://www.headphonezone.in/products/test",
      couponCode: "FRAG",
      priceAmount: 1999,
      currency: "INR",
      priority: 10,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    vi.mocked(insertOutboundClick).mockResolvedValue(undefined);

    const response = await GET(
      request(`/go/${offerId}?src=/mousepads/test-pad`, {
        "x-vercel-ip-country": "IN",
      }),
      { params: Promise.resolve({ offerId }) },
    );

    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe("https://www.headphonezone.in/products/test");
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("x-robots-tag")).toBe("noindex, nofollow");
    expect(insertOutboundClick).toHaveBeenCalledWith({
      offerId,
      productType: "mousepad",
      productSlug: "test-pad",
      storeName: "Headphone Zone",
      country: "IN",
      sourcePath: "/mousepads/test-pad",
    });
  });

  it("still redirects when click logging fails", async () => {
    vi.mocked(getActiveAffiliateOfferById).mockResolvedValue({
      id: offerId,
      productType: "iem",
      productSlug: "test-iem",
      region: "GLOBAL",
      storeName: "Linsoul",
      affiliateUrl: "https://www.linsoul.com/products/test",
      couponCode: null,
      priceAmount: null,
      currency: null,
      priority: 100,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    vi.mocked(insertOutboundClick).mockRejectedValue(new Error("db down"));
    const response = await GET(request(`/go/${offerId}`), { params: Promise.resolve({ offerId }) });
    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe("https://www.linsoul.com/products/test");
  });
});
