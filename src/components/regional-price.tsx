"use client";

import { useSyncExternalStore } from "react";
import { estimateLabel, getPrice } from "@/lib/pricing/prices";
import type { ProductKey } from "@/lib/pricing/listings";

const COUNTRY_STORAGE_KEY = "fragbasic_country";
const COUNTRY_EVENT = "fragbasic-country";

let country: string | null = null;
let request: Promise<string> | undefined;

function readStoredCountry() {
  if (typeof window === "undefined") return "";
  try {
    const stored = window.sessionStorage.getItem(COUNTRY_STORAGE_KEY) ?? "";
    return /^[A-Z]{2}$/.test(stored) ? stored : "";
  } catch {
    return "";
  }
}

function writeStoredCountry(next: string) {
  try {
    window.sessionStorage.setItem(COUNTRY_STORAGE_KEY, next);
  } catch {
    // Ignore storage failures in restricted browsing modes.
  }
}

function setCountry(next: string) {
  if (country === next) return;
  country = next;
  if (next) writeStoredCountry(next);
  window.dispatchEvent(new Event(COUNTRY_EVENT));
}

function ensureCountry() {
  if (typeof window === "undefined") return;
  if (country === null) {
    const stored = readStoredCountry();
    if (stored) country = stored;
  }
  request ??= fetch("/api/country", { cache: "no-store" })
    .then((response) => (response.ok ? response.text() : ""))
    .catch(() => "");
  void request.then((value) => {
    const next = /^[A-Z]{2}$/.test(value) ? value : (country ?? "");
    setCountry(next);
  });
}

function subscribe(callback: () => void) {
  ensureCountry();
  window.addEventListener(COUNTRY_EVENT, callback);
  return () => window.removeEventListener(COUNTRY_EVENT, callback);
}

function getSnapshot() {
  if (country === null) {
    const stored = readStoredCountry();
    if (stored) country = stored;
  }
  return country;
}

export function useCountry() {
  return useSyncExternalStore(subscribe, getSnapshot, () => null);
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
        className="inline-block min-h-[1.25em] min-w-[11.5rem] whitespace-nowrap text-muted-foreground"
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
    <span className="inline-block min-h-[1.25em] min-w-[11.5rem] whitespace-nowrap" title={price.detail}>
      {price.label}
      {details && (
        <span className="mt-1 block text-xs font-normal leading-5 text-muted-foreground">
          {price.detail}
        </span>
      )}
    </span>
  );
}
