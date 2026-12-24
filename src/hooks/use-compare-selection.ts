"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";

import {
  normalizeCompareSlugs,
  readStoredCompareSlugs,
  writeStoredCompareSlugs,
} from "@/lib/compare-selection";

const EMPTY: readonly string[] = [];

export function useCompareSelection({
  storageKey,
  eventName,
  limit,
}: {
  storageKey: string;
  eventName: string;
  limit: number;
}) {
  const subscribe = useCallback(
    (callback: () => void) => {
      if (typeof window === "undefined") return () => {};
      const onStorage = (event: StorageEvent) => {
        if (event.key === storageKey || event.key === null) callback();
      };
      window.addEventListener("storage", onStorage);
      window.addEventListener(eventName, callback);
      return () => {
        window.removeEventListener("storage", onStorage);
        window.removeEventListener(eventName, callback);
      };
    },
    [eventName, storageKey],
  );

  const getSnapshot = useCallback(
    () => readStoredCompareSlugs(storageKey, limit).join(","),
    [limit, storageKey],
  );

  const serialized = useSyncExternalStore(subscribe, getSnapshot, () => "");
  const selectedSlugs = useMemo(
    () => (serialized ? serialized.split(",") : [...EMPTY]),
    [serialized],
  );

  const setSelectedSlugs = useCallback(
    (next: readonly string[]) => {
      writeStoredCompareSlugs(storageKey, eventName, next, limit);
    },
    [eventName, limit, storageKey],
  );

  const addSlug = useCallback(
    (slug: string) => {
      const current = readStoredCompareSlugs(storageKey, limit);
      if (current.includes(slug) || current.length >= limit) return;
      writeStoredCompareSlugs(storageKey, eventName, [...current, slug], limit);
    },
    [eventName, limit, storageKey],
  );

  const removeSlug = useCallback(
    (slug: string) => {
      const current = readStoredCompareSlugs(storageKey, limit);
      writeStoredCompareSlugs(
        storageKey,
        eventName,
        current.filter((item) => item !== slug),
        limit,
      );
    },
    [eventName, limit, storageKey],
  );

  const clearSlugs = useCallback(() => {
    writeStoredCompareSlugs(storageKey, eventName, [], limit);
  }, [eventName, limit, storageKey]);

  return {
    selectedSlugs: normalizeCompareSlugs(selectedSlugs, limit),
    setSelectedSlugs,
    addSlug,
    removeSlug,
    clearSlugs,
  };
}
