"use client";

import Link from "@/components/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { useCountry } from "@/components/regional-price";
import { Button } from "@/components/ui/button";
import { affiliateRegionLabel, formatOfferPrice, sortOffersForVisitor } from "@/lib/affiliates/region";
import type { PublicAffiliateOffer } from "@/lib/affiliates/types";
import { CopyCouponButton } from "./copy-coupon-button";

export function WhereToBuy({ offers }: { offers: PublicAffiliateOffer[] }) {
  const country = useCountry();
  const pathname = usePathname();
  if (offers.length === 0) return null;

  const sorted = sortOffersForVisitor(offers, country);
  const source = encodeURIComponent(pathname || "/");

  return (
    <section
      aria-labelledby="where-to-buy-heading"
      className="soft-panel min-h-[8.5rem] p-5"
    >
      <h2 id="where-to-buy-heading" className="panel-title">
        Where to Buy
      </h2>
      <ul className="mt-4 divide-y divide-border/70">
        {sorted.map((offer) => {
          const price = formatOfferPrice(offer.priceAmount, offer.currency);
          return (
            <li
              key={offer.id}
              className="flex flex-col gap-3 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="font-medium text-foreground">{offer.storeName}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {affiliateRegionLabel(offer.region)}
                  {price ? ` · ${price}` : ""}
                </p>
                {offer.couponCode ? (
                  <div className="mt-2">
                    <CopyCouponButton code={offer.couponCode} />
                  </div>
                ) : null}
              </div>
              <Button asChild size="sm">
                <a
                  href={`/go/${offer.id}?src=${source}`}
                  target="_blank"
                  rel="sponsored noopener noreferrer"
                >
                  Buy at {offer.storeName}
                  <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </a>
              </Button>
            </li>
          );
        })}
      </ul>
      <p className="mt-4 text-xs leading-5 text-muted-foreground">
        FragBasic may earn a commission from qualifying purchases. Rankings and scores stay independent.{" "}
        <Link href="/disclosure" className="underline underline-offset-4">
          Affiliate disclosure
        </Link>
        .
      </p>
    </section>
  );
}
