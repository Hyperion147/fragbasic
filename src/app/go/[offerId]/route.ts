import { NextResponse } from "next/server";
import {
  isAffiliateOfferId,
  safeAffiliateUrl,
  safeRelativeSourcePath,
  sourcePathFromReferer,
  visitorCountryFromHeaders,
} from "@/lib/affiliates/urls";
import { getActiveAffiliateOfferById, insertOutboundClick } from "@/server/affiliates/repo";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store",
  "X-Robots-Tag": "noindex, nofollow",
};

function notFoundResponse() {
  return new NextResponse("Not found", { status: 404, headers: NO_STORE_HEADERS });
}

export async function GET(
  request: Request,
  context: { params: Promise<{ offerId: string }> },
) {
  const { offerId } = await context.params;
  if (!isAffiliateOfferId(offerId)) return notFoundResponse();

  const offer = await getActiveAffiliateOfferById(offerId);
  if (!offer) return notFoundResponse();

  const destination = safeAffiliateUrl(offer.affiliateUrl);
  if (!destination) return notFoundResponse();

  const url = new URL(request.url);
  const sourcePath =
    safeRelativeSourcePath(url.searchParams.get("src")) ??
    sourcePathFromReferer(request.headers.get("referer"), request.url);

  try {
    await insertOutboundClick({
      offerId: offer.id,
      productType: offer.productType,
      productSlug: offer.productSlug,
      storeName: offer.storeName,
      country: visitorCountryFromHeaders(request.headers),
      sourcePath,
    });
  } catch {
    // Click logging must never block the shopper redirect.
  }

  return NextResponse.redirect(destination, {
    status: 302,
    headers: NO_STORE_HEADERS,
  });
}
