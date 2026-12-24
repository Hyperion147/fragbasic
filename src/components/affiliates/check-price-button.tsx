"use client";

import { usePathname } from "next/navigation";
import { useCountry } from "@/components/regional-price";
import { Button } from "@/components/ui/button";
import { pickPreferredOffer } from "@/lib/affiliates/region";
import type { PublicAffiliateOffer } from "@/lib/affiliates/types";

export function CheckPriceButton({
  offers,
  className,
}: {
  offers: PublicAffiliateOffer[] | undefined;
  className?: string;
}) {
  const country = useCountry();
  const pathname = usePathname();
  const offer = pickPreferredOffer(offers ?? [], country);
  if (!offer) return null;
  const source = encodeURIComponent(pathname || "/");

  return (
    <Button asChild size="sm" variant="outline" className={className}>
      <a
        href={`/go/${offer.id}?src=${source}`}
        target="_blank"
        rel="sponsored noopener noreferrer"
      >
        Check Price
      </a>
    </Button>
  );
}
