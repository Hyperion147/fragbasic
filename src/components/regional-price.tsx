"use client";

import { useEffect, useState } from "react";
import { estimateLabel, getPrice } from "@/lib/pricing/prices";
import type { ProductKey } from "@/lib/pricing/listings";

let request: Promise<string> | undefined;

const COUNTRY_STORAGE_KEY = "fragbasic_country";

function readStoredCountry() {
  if (typeof window === "undefined") return "";
  try {
    const stored = window.sessionStorage.getItem(COUNTRY_STORAGE_KEY) ?? "";
    return /^[A-Z]{2}$/.test(stored) ? stored : "";
  } catch {
    return "";
  }
}

export function useCountry() {
  const [country, setCountry] = useState<string | null>(null);
  useEffect(() => {
    const stored = readStoredCountry();
    if (stored) setCountry(stored);
    request ??= fetch("/api/country", { cache: "no-store" })
      .then((response) => (response.ok ? response.text() : ""))
      .catch(() => "");
    let active = true;
    request.then((value) => {
      const next = /^[A-Z]{2}$/.test(value) ? value : stored;
      if (next) {
        try {
          window.sessionStorage.setItem(COUNTRY_STORAGE_KEY, next);
        } catch {
          // Ignore storage failures in restricted browsing modes.
        }
      }
      if (active) setCountry(next);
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
  const country = useCountry();
  if (country === null) {
    return (
      <span
        className="inline-block min-h-[1.25em] min-w-[7.5rem] text-muted-foreground"
        aria-live="polite"
      >
        Checking local price
        {details ? (
          <span className="mt-1 block min-h-5 text-xs font-normal leading-5">
            &nbsp;
          </span>
        ) : null}
      </span>
    );
  }
  const price = getPrice(product, country ?? "");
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
