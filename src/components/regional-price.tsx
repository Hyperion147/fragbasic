"use client";

import { useEffect, useState } from "react";
import { estimateLabel, getPrice } from "@/lib/pricing/prices";
import type { ProductKey } from "@/lib/pricing/listings";

let request: Promise<string> | undefined;

export function useCountry() {
  const [country, setCountry] = useState("");
  useEffect(() => {
    request ??= fetch("/api/country", { cache: "no-store" })
      .then((response) => (response.ok ? response.text() : ""))
      .catch(() => "");
    let active = true;
    request.then((value) => {
      if (active) setCountry(value);
    });
    return () => {
      active = false;
    };
  }, []);
  return country;
}

type Props = {
  product: ProductKey;
  inr?: number;
  usd?: number;
  details?: boolean;
};

export function RegionalPrice({ product, inr, usd, details }: Props) {
  const price = getPrice(product, useCountry());
  if (!price) return <>{estimateLabel(inr, usd)}</>;
  return (
    <span title={price.detail}>
      {price.label}
      {details && (
        <span className="mt-1 block text-xs font-normal leading-5 text-muted-foreground">
          {price.detail}
        </span>
      )}
    </span>
  );
}
