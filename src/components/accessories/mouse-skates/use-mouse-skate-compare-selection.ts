"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";

import { MOUSE_SKATE_COMPARE_LIMIT } from "@/lib/accessories/mouse-skates";

const STORAGE_KEY = "fragbasic_mouse_skate_compare_v1";
const SYNC_EVENT = "fragbasic:mouse-skate-compare-change";
const EMPTY_SLUGS: readonly string[] = [];

let cachedRaw: string | null = null;
let cachedParsed: readonly string[] = EMPTY_SLUGS;

function normalizeSlugs(slugs: readonly string[]): string[] {
  return Array.from(
    new Set(
      slugs
        .map((slug) => slug.trim())
        .filter(Boolean),
    ),
  ).slice(0, MOUSE_SKATE_COMPARE_LIMIT);
}

function getClientSnapshot(): readonly string[] {
  if (typeof window === "undefined") return EMPTY_SLUGS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) {
      return cachedParsed;
    }
    cachedRaw = raw;
    if (!raw) {
      cachedParsed = EMPTY_SLUGS;
      return cachedParsed;
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      cachedParsed = EMPTY_SLUGS;
      return cachedParsed;
    }
    cachedParsed = normalizeSlugs(
      parsed.filter((item): item is string => typeof item === "string"),
    );
    return cachedParsed;
  } catch {
    return EMPTY_SLUGS;
  }
}

function getServerSnapshot(): readonly string[] {
  return EMPTY_SLUGS;
}

function subscribe(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY || event.key === null) {
      callback();
    }
  };
  const onSync = () => callback();
  window.addEventListener("storage", onStorage);
  window.addEventListener(SYNC_EVENT, onSync);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(SYNC_EVENT, onSync);
  };
}

export function writeStoredMouseSkateCompareSlugs(slugs: readonly string[]) {
  if (typeof window === "undefined") return;
  const normalized = normalizeSlugs(slugs);
  const serialized = JSON.stringify(normalized);
  if (serialized === cachedRaw) return;
  cachedRaw = serialized;
  cachedParsed = normalized;
  try {
    if (normalized.length === 0) {
      window.localStorage.removeItem(STORAGE_KEY);
      cachedRaw = null;
      cachedParsed = EMPTY_SLUGS;
    } else {
      window.localStorage.setItem(STORAGE_KEY, serialized);
    }
  } catch {
    // Ignore storage errors in restricted browsing modes; in-memory cache still notifies listeners.
  }
  window.dispatchEvent(new Event(SYNC_EVENT));
}

export function useMouseSkateCompareSelection(validSlugs?: ReadonlySet<string>) {
  const stored = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot,
  );

  const selectedSlugs = useMemo(() => {
    if (!validSlugs) return [...stored];
    return stored.filter((slug) => validSlugs.has(slug));
  }, [stored, validSlugs]);

  const setSelectedSlugs = useCallback((next: readonly string[]) => {
    writeStoredMouseSkateCompareSlugs(next);
  }, []);

  const toggleSlug = useCallback((slug: string) => {
    const current = getClientSnapshot();
    if (current.includes(slug)) {
      writeStoredMouseSkateCompareSlugs(current.filter((item) => item !== slug));
      return;
    }
    if (current.length >= MOUSE_SKATE_COMPARE_LIMIT) {
      return;
    }
    writeStoredMouseSkateCompareSlugs([...current, slug]);
  }, []);

  const addSlug = useCallback((slug: string) => {
    const current = getClientSnapshot();
    if (current.includes(slug) || current.length >= MOUSE_SKATE_COMPARE_LIMIT) {
      return;
    }
    writeStoredMouseSkateCompareSlugs([...current, slug]);
  }, []);

  const removeSlug = useCallback((slug: string) => {
    const current = getClientSnapshot();
    writeStoredMouseSkateCompareSlugs(current.filter((item) => item !== slug));
  }, []);

  const clearSlugs = useCallback(() => {
    writeStoredMouseSkateCompareSlugs([]);
  }, []);

  return {
    selectedSlugs,
    setSelectedSlugs,
    toggleSlug,
    addSlug,
    removeSlug,
    clearSlugs,
  };
}
