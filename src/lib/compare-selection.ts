export const MOUSEPAD_COMPARE_LIMIT = 3;
export const IEM_COMPARE_LIMIT = 2;
export const MOUSEPAD_COMPARE_STORAGE_KEY = "fragbasic_last_mousepad_compare";
export const IEM_COMPARE_STORAGE_KEY = "fragbasic_last_iem_compare";
export const MOUSEPAD_COMPARE_EVENT = "fragbasic:mousepad-compare-change";
export const IEM_COMPARE_EVENT = "fragbasic:iem-compare-change";

export function normalizeCompareSlugs(slugs: readonly string[], limit: number) {
  return Array.from(
    new Set(slugs.map((slug) => slug.trim()).filter(Boolean)),
  ).slice(0, limit);
}

export function readStoredCompareSlugs(storageKey: string, limit: number): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return normalizeCompareSlugs(
      parsed.filter((item): item is string => typeof item === "string"),
      limit,
    );
  } catch {
    return [];
  }
}

export function writeStoredCompareSlugs(
  storageKey: string,
  eventName: string,
  slugs: readonly string[],
  limit: number,
) {
  if (typeof window === "undefined") return;
  const normalized = normalizeCompareSlugs(slugs, limit);
  try {
    if (normalized.length === 0) {
      window.localStorage.removeItem(storageKey);
    } else {
      window.localStorage.setItem(storageKey, JSON.stringify(normalized));
    }
  } catch {
    // Ignore storage errors in restricted browsing modes.
  }
  window.dispatchEvent(new Event(eventName));
}

export function appendCompareSlug(
  storageKey: string,
  eventName: string,
  slug: string,
  limit: number,
) {
  const current = readStoredCompareSlugs(storageKey, limit);
  if (current.includes(slug) || current.length >= limit) return current;
  const next = [...current, slug];
  writeStoredCompareSlugs(storageKey, eventName, next, limit);
  return next;
}
