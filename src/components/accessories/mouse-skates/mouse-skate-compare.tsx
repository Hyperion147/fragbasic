"use client";

import {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "@/components/link";
import { usePathname } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Check,
  Filter,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Trash2,
  X,
} from "lucide-react";

import { MouseSkateMedia } from "@/components/accessories/mouse-skates/mouse-skate-media";
import {
  useMouseSkateCompareSelection,
  writeStoredMouseSkateCompareSlugs,
} from "@/components/accessories/mouse-skates/use-mouse-skate-compare-selection";
import {
  CatalogQuerySync,
  replaceCatalogUrl,
} from "@/components/catalog-query-sync";
import { ClientShareButton } from "@/components/ClientShareButton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  DEFAULT_MOUSE_SKATE_FILTERS,
  MOUSE_SKATE_COMPARE_LIMIT,
  buildMouseSkateCatalogHref,
  buildMouseSkateCompareHref,
  buildMouseSkateStarterMatchups,
  filterAndSortMouseSkates,
  formatMouseSkateColorName,
  formatMouseSkateCompatibility,
  formatMouseSkateEdgeProfile,
  formatMouseSkateMaterial,
  formatMouseSkateShape,
  getMouseSkateCompatibilityType,
  getMouseSkateDimensionsSummary,
  getMouseSkateEffectiveSurfaceFit,
  getMouseSkateEvidenceSummary,
  getMouseSkateFullName,
  getMouseSkateIllustrationVisual,
  getMouseSkateSupportedSurfaces,
  getMouseSkateSurfaceFitClass,
  getRelatedMouseSkates,
  parseMouseSkateCompareParams,
  summarizeMouseSkateDifferences,
} from "@/lib/accessories/mouse-skates";
import { cn } from "@/lib/utils";
import type { MouseSkate, MouseSkateSurfaceFit } from "@/types/accessory";
import { CheckPriceButton } from "@/components/affiliates/check-price-button";
import { affiliateProductKey, type AffiliateOfferMap } from "@/lib/affiliates/types";

type PickerTarget =
  | { mode: "add" }
  | { mode: "replace"; slotIndex: number }
  | null;

type PickerQuickFilter =
  | "all"
  | "cloth"
  | "glass"
  | "dots"
  | "donuts"
  | "pills"
  | "mouse-specific";

type ComparisonCell = {
  compareKey: string;
  render: React.ReactNode;
};

type ComparisonRow = {
  id: string;
  label: string;
  cells: ComparisonCell[];
  differs: boolean;
  showDiffBadge: boolean;
  hasAnyVerifiedValue: boolean;
};

type ComparisonSection = {
  id: string;
  title: string;
  subtitle: string;
  rows: ComparisonRow[];
};

const QUICK_FILTERS: ReadonlyArray<{ key: PickerQuickFilter; label: string }> = [
  { key: "all", label: "All" },
  { key: "cloth", label: "Cloth" },
  { key: "glass", label: "Glass" },
  { key: "dots", label: "Dots" },
  { key: "donuts", label: "Donuts" },
  { key: "pills", label: "Pills" },
  { key: "mouse-specific", label: "Mouse-specific" },
];

function normalizeCompareKey(value: string | null | undefined): string {
  if (!value) return "__empty__";
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

function buildRow(
  id: string,
  label: string,
  cells: ComparisonCell[],
  options: { showDiffBadge?: boolean } = {},
): ComparisonRow {
  const keys = cells.map((cell) => cell.compareKey);
  const differs = new Set(keys).size > 1;
  const hasAnyVerifiedValue = keys.some((key) => key !== "__empty__");
  return {
    id,
    label,
    cells,
    differs,
    showDiffBadge: options.showDiffBadge ?? true,
    hasAnyVerifiedValue,
  };
}

export function MouseSkateCompare({
  skates,
  initialLeftSlug,
  offersByProduct = {},
}: {
  skates: MouseSkate[];
  initialLeftSlug?: string;
  offersByProduct?: AffiliateOfferMap;
}) {
  const pathname = usePathname();
  const [urlParams, setUrlParams] = useState<URLSearchParams | null>(null);
  const [dismissedInvalid, setDismissedInvalid] = useState(false);
  const [differencesOnly, setDifferencesOnly] = useState(false);
  const [pickerTarget, setPickerTarget] = useState<PickerTarget>(null);
  const [inlineQuery, setInlineQuery] = useState("");
  const didHydrateFromStorage = useRef(false);

  const skateBySlug = useMemo(
    () => new Map(skates.map((skate) => [skate.slug, skate])),
    [skates],
  );
  const validSlugs = useMemo(() => new Set(skateBySlug.keys()), [skateBySlug]);

  const { selectedSlugs: storedSlugs } = useMouseSkateCompareSelection(validSlugs);

  const parsedUrl = useMemo(() => {
    if (!urlParams) {
      if (initialLeftSlug && validSlugs.has(initialLeftSlug)) {
        return {
          slugs: [initialLeftSlug],
          invalidSlugs: [],
          hasExplicitParam: true,
        };
      }
      return { slugs: [], invalidSlugs: [], hasExplicitParam: false };
    }
    return parseMouseSkateCompareParams(urlParams, validSlugs);
  }, [initialLeftSlug, urlParams, validSlugs]);

  const activeSlugs = useMemo(() => {
    if (parsedUrl.hasExplicitParam) {
      return parsedUrl.slugs;
    }
    return storedSlugs;
  }, [parsedUrl.hasExplicitParam, parsedUrl.slugs, storedSlugs]);

  const commitSlugs = useCallback(
    (nextSlugs: string[]) => {
      const normalized = Array.from(
        new Set(nextSlugs.filter((slug) => validSlugs.has(slug))),
      ).slice(0, MOUSE_SKATE_COMPARE_LIMIT);

      writeStoredMouseSkateCompareSlugs(normalized);
      const nextParams = new URLSearchParams();
      if (normalized.length === 1) {
        nextParams.set("left", normalized[0]);
      } else if (normalized.length > 1) {
        nextParams.set("skates", normalized.join(","));
      } else {
        // Explicit empty param prevents re-hydrating cleared selection from storage
        nextParams.set("skates", "");
      }
      const nextUrl =
        normalized.length === 0
          ? `${pathname}?skates=`
          : buildMouseSkateCompareHref(normalized);
      setUrlParams(nextParams);
      setDismissedInvalid(true);
      replaceCatalogUrl(nextUrl);
    },
    [pathname, validSlugs],
  );

  // Sync URL selection into shared compare store so returning to catalog preserves selections,
  // or reflect stored selections in URL when arriving cleanly without params.
  useEffect(() => {
    if (!urlParams) return;
    if (parsedUrl.hasExplicitParam) {
      if (parsedUrl.slugs.length > 0) {
        writeStoredMouseSkateCompareSlugs(parsedUrl.slugs);
      }
      return;
    }

    if (!didHydrateFromStorage.current && storedSlugs.length > 0) {
      didHydrateFromStorage.current = true;
      replaceCatalogUrl(buildMouseSkateCompareHref(storedSlugs));
    }
  }, [parsedUrl.hasExplicitParam, parsedUrl.slugs, storedSlugs, urlParams]);

  const selectedSkates = useMemo(
    () =>
      activeSlugs
        .map((slug) => skateBySlug.get(slug))
        .filter((skate): skate is MouseSkate => Boolean(skate)),
    [activeSlugs, skateBySlug],
  );

  const shareHref = useMemo(
    () => buildMouseSkateCompareHref(activeSlugs),
    [activeSlugs],
  );
  const catalogHref = useMemo(
    () => buildMouseSkateCatalogHref(activeSlugs),
    [activeSlugs],
  );

  const handleSelectFromPicker = useCallback(
    (slug: string) => {
      if (!pickerTarget) return;
      if (pickerTarget.mode === "replace") {
        const next = [...activeSlugs];
        next[pickerTarget.slotIndex] = slug;
        commitSlugs(next);
      } else {
        if (activeSlugs.includes(slug)) return;
        commitSlugs([...activeSlugs, slug]);
      }
      setPickerTarget(null);
    },
    [activeSlugs, commitSlugs, pickerTarget],
  );

  const handleAddSlug = useCallback(
    (slug: string) => {
      if (
        activeSlugs.includes(slug) ||
        activeSlugs.length >= MOUSE_SKATE_COMPARE_LIMIT
      ) {
        return;
      }
      commitSlugs([...activeSlugs, slug]);
      setInlineQuery("");
    },
    [activeSlugs, commitSlugs],
  );

  const handleRemoveSlug = useCallback(
    (slug: string) => {
      commitSlugs(activeSlugs.filter((item) => item !== slug));
    },
    [activeSlugs, commitSlugs],
  );

  const handleClearAll = useCallback(() => {
    commitSlugs([]);
    setDifferencesOnly(false);
  }, [commitSlugs]);

  const differenceHighlights = useMemo(
    () => summarizeMouseSkateDifferences(selectedSkates),
    [selectedSkates],
  );

  const sections = useMemo<ComparisonSection[]>(() => {
    if (selectedSkates.length < 2) return [];
    return buildComparisonSections(selectedSkates);
  }, [selectedSkates]);

  const totalRowCount = useMemo(
    () => sections.reduce((sum, section) => sum + section.rows.length, 0),
    [sections],
  );
  const differingRowCount = useMemo(
    () =>
      sections.reduce(
        (sum, section) => sum + section.rows.filter((row) => row.differs).length,
        0,
      ),
    [sections],
  );

  const starterMatchups = useMemo(
    () => buildMouseSkateStarterMatchups(skates),
    [skates],
  );

  const singleSkateSuggestions = useMemo(() => {
    if (selectedSkates.length !== 1) return [];
    return getRelatedMouseSkates(selectedSkates[0], skates, 4);
  }, [selectedSkates, skates]);

  const deferredInlineQuery = useDeferredValue(inlineQuery);
  const inlineQuickMatches = useMemo(() => {
    const q = deferredInlineQuery.trim();
    if (!q) return [];
    return filterAndSortMouseSkates(skates, {
      ...DEFAULT_MOUSE_SKATE_FILTERS,
      query: q,
    })
      .filter((item) => !activeSlugs.includes(item.slug))
      .slice(0, 6);
  }, [activeSlugs, deferredInlineQuery, skates]);

  const invalidSlugs = dismissedInvalid ? [] : parsedUrl.invalidSlugs;

  return (
    <div className="space-y-6">
      <CatalogQuerySync onChange={setUrlParams} />

      {/* Top utility controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" asChild className="h-9">
            <Link href={catalogHref}>
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              Back to catalog
            </Link>
          </Button>
          <span className="font-mono text-xs text-muted-foreground">
            {selectedSkates.length} / {MOUSE_SKATE_COMPARE_LIMIT} selected
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {selectedSkates.length > 0 ? (
            <>
              <ClientShareButton href={shareHref} label="Share comparison" />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleClearAll}
                className="h-9 text-xs text-muted-foreground hover:text-foreground"
              >
                <Trash2 className="size-3.5" aria-hidden="true" />
                Clear all
              </Button>
            </>
          ) : null}
        </div>
      </div>

      {/* Invalid / unpublished slug warning */}
      {invalidSlugs.length > 0 ? (
        <div
          role="status"
          className="flex items-start justify-between gap-3 rounded-xl border border-[var(--fit-usable-border)] bg-[var(--fit-usable-bg)] px-4 py-3 text-xs leading-5 text-[var(--fit-usable-fg)]"
        >
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <p>
              Skipped unavailable selection
              {invalidSlugs.length > 1 ? "s" : ""}:{" "}
              <span className="font-mono font-semibold">
                {invalidSlugs.join(", ")}
              </span>
              . Only published mouse skates can be compared.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setDismissedInvalid(true)}
            aria-label="Dismiss notice"
            className="inline-flex size-6 shrink-0 items-center justify-center rounded hover:bg-black/10"
          >
            <X className="size-3.5" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {/* 3-Slot Comparison Selector Strip */}
      <section aria-label="Selected mouse skates" className="grid gap-3 md:grid-cols-3">
        {Array.from({ length: MOUSE_SKATE_COMPARE_LIMIT }).map((_, slotIndex) => {
          const skate = selectedSkates[slotIndex];

          if (skate) {
            const fullName = getMouseSkateFullName(skate);
            const dims = getMouseSkateDimensionsSummary(skate);
            const visual = getMouseSkateIllustrationVisual(skate);

            return (
              <div
                key={skate.slug}
                className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-card/80 p-3.5"
              >
                <div className="flex items-start gap-3">
                  <Link
                    href={`/accessories/mouse-skates/${skate.slug}`}
                    className="shrink-0"
                    aria-label={`Open ${fullName} specs`}
                  >
                    <MouseSkateMedia skate={skate} size="sm" />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="size-2 shrink-0 rounded-full border border-foreground/20"
                        style={{ backgroundColor: visual.primaryHex }}
                        aria-hidden="true"
                      />
                      <p className="truncate text-[11px] font-medium text-muted-foreground">
                        {skate.brand}
                      </p>
                    </div>
                    <h2 className="mt-0.5 line-clamp-2 font-heading text-sm font-semibold leading-snug text-foreground">
                      <Link
                        href={`/accessories/mouse-skates/${skate.slug}`}
                        className="transition-colors hover:text-brand-hover"
                      >
                        {skate.name}
                      </Link>
                    </h2>
                    <p className="mt-1 truncate font-mono text-[11px] text-muted-foreground">
                      {[
                        formatMouseSkateMaterial(skate.material),
                        formatMouseSkateShape(skate.shape),
                        dims.thickness,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveSlug(skate.slug)}
                    aria-label={`Remove ${fullName} from comparison`}
                    className="inline-flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    <X className="size-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-border/70 pt-2.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    onClick={() => setPickerTarget({ mode: "replace", slotIndex })}
                    className="h-7 gap-1.5 text-xs"
                  >
                    <RefreshCw className="size-3" aria-hidden="true" />
                    Replace
                  </Button>
                  <div className="flex items-center gap-2">
                    <CheckPriceButton offers={offersByProduct[affiliateProductKey("skate", skate.slug)]} />
                    <Link
                      href={`/accessories/mouse-skates/${skate.slug}`}
                      className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
                    >
                      Full specs
                      <ArrowUpRight className="size-3" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          }

          return (
            <button
              key={`empty-slot-${slotIndex}`}
              type="button"
              onClick={() => setPickerTarget({ mode: "add" })}
              className="flex min-h-[116px] flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-card/35 p-4 text-center transition-colors hover:border-brand/55 hover:bg-card/70 active:scale-[0.99]"
            >
              <span className="inline-flex size-8 items-center justify-center rounded-full border border-border bg-background/80 text-muted-foreground">
                <Plus className="size-4" aria-hidden="true" />
              </span>
              <span className="text-xs font-medium text-foreground">
                Add skate {slotIndex + 1}
              </span>
              <span className="text-[11px] text-muted-foreground">
                Search {skates.length} published skates
              </span>
            </button>
          );
        })}
      </section>

      {/* STATE 1: Empty state (0 selected) */}
      {selectedSkates.length === 0 ? (
        <section className="space-y-5 rounded-xl border border-border bg-card/55 p-5 sm:p-6">
          <div className="max-w-2xl space-y-1.5">
            <h2 className="font-heading text-lg font-semibold text-foreground">
              Pick 2 or 3 mouse skates to compare
            </h2>
            <p className="text-sm text-muted-foreground">
              Search by brand, model, contact material, or form factor — or load a
              verified matchup below to see material, construction, and surface
              differences side by side.
            </p>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                value={inlineQuery}
                onChange={(event) => setInlineQuery(event.target.value)}
                placeholder="Search e.g. Jade, Obsidian, UHMWPE, donuts, Corepad..."
                aria-label="Quick search skates to compare"
                className="h-10 pl-9"
              />
            </div>
            <Button
              type="button"
              onClick={() => setPickerTarget({ mode: "add" })}
              className="h-10 shrink-0"
            >
              <Plus className="size-4" aria-hidden="true" />
              Browse all skates
            </Button>
          </div>

          {inlineQuickMatches.length > 0 ? (
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {inlineQuickMatches.map((skate) => (
                <QuickAddRow
                  key={skate.slug}
                  skate={skate}
                  onAdd={handleAddSlug}
                />
              ))}
            </div>
          ) : null}

          {starterMatchups.length > 0 ? (
            <div className="space-y-2.5 border-t border-border/70 pt-4">
              <p className="text-xs font-semibold uppercase text-muted-foreground">
                Suggested starter matchups
              </p>
              <div className="grid gap-3 md:grid-cols-3">
                {starterMatchups.map((matchup) => (
                  <button
                    key={matchup.id}
                    type="button"
                    onClick={() => commitSlugs(matchup.slugs)}
                    className="flex flex-col items-start rounded-xl border border-border bg-background/70 p-3.5 text-left transition-colors hover:border-brand/55 hover:bg-card active:scale-[0.98]"
                  >
                    <span className="font-heading text-sm font-semibold text-foreground">
                      {matchup.title}
                    </span>
                    <span className="mt-1 text-xs leading-5 text-muted-foreground">
                      {matchup.subtitle}
                    </span>
                    <span className="mt-2.5 inline-flex items-center gap-1 text-xs font-medium text-brand-hover">
                      <ArrowLeftRight className="size-3" aria-hidden="true" />
                      Load {matchup.slugs.length} skates
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </section>
      ) : null}

      {/* STATE 2: Single-product state (1 selected) */}
      {selectedSkates.length === 1 ? (
        <section className="space-y-5 rounded-xl border border-border bg-card/60 p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-heading text-base font-semibold text-foreground sm:text-lg">
                Add 1 or 2 more skates to compare with{" "}
                {getMouseSkateFullName(selectedSkates[0])}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Pick a related skate below or search the catalog to unlock side-by-side
                differences.
              </p>
            </div>
            <Button
              type="button"
              onClick={() => setPickerTarget({ mode: "add" })}
              className="h-9 shrink-0"
            >
              <Plus className="size-4" aria-hidden="true" />
              Add second skate
            </Button>
          </div>

          {singleSkateSuggestions.length > 0 ? (
            <div className="space-y-2.5">
              <p className="text-xs font-semibold uppercase text-muted-foreground">
                Suggested alternatives to compare against
              </p>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {singleSkateSuggestions.map(({ skate: candidate, reason }) => (
                  <div
                    key={candidate.slug}
                    className="flex items-center justify-between gap-3 rounded-lg border border-border bg-background/75 p-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {getMouseSkateFullName(candidate)}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {reason}
                      </p>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => handleAddSlug(candidate.slug)}
                      className="h-8 shrink-0 text-xs"
                    >
                      <Plus className="size-3.5" aria-hidden="true" />
                      Compare
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          <SingleSkateQuickOverview skate={selectedSkates[0]} />
        </section>
      ) : null}

      {/* STATE 3: 2- or 3-Product Comparison Matrix */}
      {selectedSkates.length >= 2 ? (
        <div className="space-y-6">
          {/* Lead with Meaningful Differences + Differences-Only Toggle */}
          <section
            aria-label="Key factual differences"
            className="rounded-xl border border-border bg-card/70 p-4 sm:p-5"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-heading text-base font-semibold text-foreground">
                  Key factual differences
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Highlights where the selected skates diverge — no automatic scoring or
                  winner ranking.
                </p>
              </div>

              <div
                role="group"
                aria-label="Filter comparison rows"
                className="inline-flex w-fit items-center rounded-lg border border-border bg-background/80 p-0.5"
              >
                <button
                  type="button"
                  aria-pressed={!differencesOnly}
                  onClick={() => setDifferencesOnly(false)}
                  className={cn(
                    "inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors",
                    !differencesOnly
                      ? "bg-card text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  All rows ({totalRowCount})
                </button>
                <button
                  type="button"
                  aria-pressed={differencesOnly}
                  onClick={() => setDifferencesOnly(true)}
                  className={cn(
                    "inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors",
                    differencesOnly
                      ? "bg-[color:color-mix(in_srgb,var(--brand)_18%,var(--card))] text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Filter className="size-3" aria-hidden="true" />
                  Differences only ({differingRowCount})
                </button>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {differenceHighlights.map((item) => (
                <div
                  key={item.key}
                  className={cn(
                    "rounded-lg border px-3 py-2.5",
                    item.differs
                      ? "border-brand/35 bg-[color:color-mix(in_srgb,var(--brand)_7%,var(--background))]"
                      : "border-border/80 bg-background/60",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-muted-foreground">
                      {item.label}
                    </span>
                    <span
                      className={cn(
                        "rounded px-1.5 py-0.5 font-mono text-[10px]",
                        item.differs
                          ? "bg-[color:color-mix(in_srgb,var(--brand)_16%,transparent)] text-foreground"
                          : "bg-muted text-muted-foreground",
                      )}
                    >
                      {item.differs ? "Differs" : "Matches"}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-medium leading-5 text-foreground sm:text-sm">
                    {item.summary}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Desktop sticky column header bar */}
          <div className="sticky top-16 z-20 hidden rounded-xl border border-border bg-popover/95 px-4 py-2.5 shadow-sm backdrop-blur-md md:block">
            <div
              className={cn(
                "grid items-center gap-4",
                selectedSkates.length === 2
                  ? "grid-cols-[172px_repeat(2,minmax(0,1fr))]"
                  : "grid-cols-[164px_repeat(3,minmax(0,1fr))]",
              )}
            >
              <span className="font-mono text-[11px] uppercase text-muted-foreground">
                Attribute
              </span>
              {selectedSkates.map((skate) => {
                const visual = getMouseSkateIllustrationVisual(skate);
                return (
                  <div
                    key={skate.slug}
                    className="flex min-w-0 items-center gap-2"
                  >
                    <span
                      className="size-2.5 shrink-0 rounded-full border border-foreground/20"
                      style={{ backgroundColor: visual.primaryHex }}
                      aria-hidden="true"
                    />
                    <Link
                      href={`/accessories/mouse-skates/${skate.slug}`}
                      className="truncate text-xs font-semibold text-foreground transition-colors hover:text-brand-hover"
                    >
                      {getMouseSkateFullName(skate)}
                    </Link>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Comparison sections */}
          <div className="space-y-5">
            {sections.map((section) => {
              const visibleRows = differencesOnly
                ? section.rows.filter((row) => row.differs)
                : section.rows;

              if (visibleRows.length === 0) {
                return (
                  <section
                    key={section.id}
                    className="rounded-xl border border-border/70 bg-card/40 px-4 py-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-heading text-sm font-semibold text-foreground">
                        {section.title}
                      </h3>
                      <span className="text-xs text-muted-foreground">
                        No differences across selected skates in this section
                      </span>
                    </div>
                  </section>
                );
              }

              return (
                <section
                  key={section.id}
                  aria-labelledby={`compare-section-${section.id}`}
                  className="overflow-hidden rounded-xl border border-border bg-card/65"
                >
                  <div className="border-b border-border bg-card/85 px-4 py-3">
                    <h3
                      id={`compare-section-${section.id}`}
                      className="font-heading text-sm font-semibold text-foreground sm:text-base"
                    >
                      {section.title}
                    </h3>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {section.subtitle}
                    </p>
                  </div>

                  {/* Desktop aligned multi-column table */}
                  <div className="hidden divide-y divide-border/70 md:block">
                    {visibleRows.map((row) => (
                      <div
                        key={row.id}
                        className={cn(
                          "grid gap-4 px-4 py-3.5",
                          selectedSkates.length === 2
                            ? "grid-cols-[172px_repeat(2,minmax(0,1fr))]"
                            : "grid-cols-[164px_repeat(3,minmax(0,1fr))]",
                          row.differs &&
                            row.showDiffBadge &&
                            "bg-[color:color-mix(in_srgb,var(--brand)_4%,transparent)]",
                        )}
                      >
                        <div className="min-w-0 pr-2">
                          <p className="text-xs font-medium text-foreground">
                            {row.label}
                          </p>
                          {row.differs && row.showDiffBadge ? (
                            <span className="mt-1 inline-flex rounded bg-[color:color-mix(in_srgb,var(--brand)_14%,transparent)] px-1.5 py-0.5 font-mono text-[10px] text-foreground">
                              Differs
                            </span>
                          ) : null}
                        </div>
                        {row.cells.map((cell, index) => (
                          <div
                            key={`${row.id}-${selectedSkates[index].slug}`}
                            className="min-w-0 text-sm leading-5 text-foreground"
                          >
                            {cell.render}
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>

                  {/* Mobile stacked labeled comparison blocks (zero horizontal overflow) */}
                  <div className="divide-y divide-border/80 md:hidden">
                    {visibleRows.map((row) => (
                      <div
                        key={row.id}
                        className={cn(
                          "space-y-2.5 p-3.5",
                          row.differs &&
                            row.showDiffBadge &&
                            "bg-[color:color-mix(in_srgb,var(--brand)_4%,transparent)]",
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="text-xs font-semibold uppercase text-muted-foreground">
                            {row.label}
                          </h4>
                          {row.differs && row.showDiffBadge ? (
                            <span className="rounded bg-[color:color-mix(in_srgb,var(--brand)_16%,transparent)] px-1.5 py-0.5 font-mono text-[10px] text-foreground">
                              Differs
                            </span>
                          ) : null}
                        </div>
                        <div className="space-y-2">
                          {row.cells.map((cell, index) => {
                            const skate = selectedSkates[index];
                            const visual = getMouseSkateIllustrationVisual(skate);
                            return (
                              <div
                                key={`${row.id}-mobile-${skate.slug}`}
                                className="rounded-lg border border-border/75 bg-background/70 px-3 py-2"
                              >
                                <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                                  <span
                                    className="size-2 shrink-0 rounded-full border border-foreground/20"
                                    style={{ backgroundColor: visual.primaryHex }}
                                    aria-hidden="true"
                                  />
                                  <span className="truncate">
                                    {getMouseSkateFullName(skate)}
                                  </span>
                                </div>
                                <div className="mt-1 text-sm leading-5 text-foreground">
                                  {cell.render}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* Searchable Product Picker Sheet */}
      <MouseSkatePickerSheet
        open={pickerTarget !== null}
        onOpenChange={(open) => {
          if (!open) setPickerTarget(null);
        }}
        skates={skates}
        selectedSlugs={activeSlugs}
        replacingSlug={
          pickerTarget?.mode === "replace"
            ? selectedSkates[pickerTarget.slotIndex]?.slug
            : undefined
        }
        onSelect={handleSelectFromPicker}
      />
    </div>
  );
}

function QuickAddRow({
  skate,
  onAdd,
}: {
  skate: MouseSkate;
  onAdd: (slug: string) => void;
}) {
  const fullName = getMouseSkateFullName(skate);
  const dims = getMouseSkateDimensionsSummary(skate);
  return (
    <div className="flex items-center justify-between gap-2.5 rounded-lg border border-border bg-background/80 px-3 py-2.5">
      <div className="min-w-0">
        <p className="truncate text-xs font-semibold text-foreground sm:text-sm">
          {fullName}
        </p>
        <p className="mt-0.5 truncate font-mono text-[11px] text-muted-foreground">
          {[
            formatMouseSkateMaterial(skate.material),
            formatMouseSkateShape(skate.shape),
            dims.thickness,
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </div>
      <Button
        type="button"
        size="xs"
        variant="outline"
        onClick={() => onAdd(skate.slug)}
        className="h-7 shrink-0"
      >
        <Plus className="size-3" aria-hidden="true" />
        Add
      </Button>
    </div>
  );
}

function SingleSkateQuickOverview({ skate }: { skate: MouseSkate }) {
  const dims = getMouseSkateDimensionsSummary(skate);
  const supported = getMouseSkateSupportedSurfaces(skate);
  const evidence = getMouseSkateEvidenceSummary(skate);

  return (
    <div className="rounded-lg border border-border/80 bg-background/60 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold uppercase text-muted-foreground">
          Current selection snapshot
        </p>
        <Badge variant="outline" className="text-[11px]">
          {evidence.badgeLabel}
        </Badge>
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
        <div>
          <dt className="text-muted-foreground">Material</dt>
          <dd className="mt-0.5 font-medium text-foreground">
            {formatMouseSkateMaterial(skate.material)}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Shape</dt>
          <dd className="mt-0.5 font-medium text-foreground">
            {formatMouseSkateShape(skate.shape)}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Dimensions</dt>
          <dd className="mt-0.5 font-mono font-medium text-foreground">
            {dims.compact ?? "Not verified"}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Recommended pads</dt>
          <dd className="mt-0.5 font-medium text-foreground">
            {supported.length > 0
              ? supported.map((s) => s.label).join(", ")
              : "Unverified"}
          </dd>
        </div>
      </dl>
    </div>
  );
}

function MouseSkatePickerSheet({
  open,
  onOpenChange,
  skates,
  selectedSlugs,
  replacingSlug,
  onSelect,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  skates: MouseSkate[];
  selectedSlugs: string[];
  replacingSlug?: string;
  onSelect: (slug: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [quickFilter, setQuickFilter] = useState<PickerQuickFilter>("all");
  const deferredQuery = useDeferredValue(query);

  const filtered = useMemo(() => {
    const base = {
      ...DEFAULT_MOUSE_SKATE_FILTERS,
      query: deferredQuery,
      ...(quickFilter === "cloth" || quickFilter === "glass"
        ? { surface: quickFilter }
        : {}),
      ...(quickFilter === "dots" ||
      quickFilter === "donuts" ||
      quickFilter === "pills" ||
      quickFilter === "mouse-specific"
        ? { shape: quickFilter }
        : {}),
    };
    return filterAndSortMouseSkates(skates, base);
  }, [deferredQuery, quickFilter, skates]);

  const blockedSet = useMemo(
    () => new Set(selectedSlugs.filter((slug) => slug !== replacingSlug)),
    [replacingSlug, selectedSlugs],
  );

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 border-border p-0 sm:max-w-md"
      >
        <SheetHeader className="border-b border-border px-4 pb-3 pt-5 sm:px-5">
          <SheetTitle>
            {replacingSlug ? "Replace compared skate" : "Add skate to compare"}
          </SheetTitle>
          <SheetDescription>
            Search by brand, model, material, shape, or filter by pad surface.
          </SheetDescription>

          <div className="mt-3 space-y-2.5">
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search brand, model, PTFE, UHMWPE..."
                aria-label="Search mouse skates to compare"
                className="h-10 pl-9 pr-9"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear picker search"
                  className="absolute top-1/2 right-2 inline-flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              ) : null}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {QUICK_FILTERS.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  aria-pressed={quickFilter === item.key}
                  onClick={() => setQuickFilter(item.key)}
                  className={cn(
                    "rounded-md border px-2 py-1 text-[11px] font-medium transition-colors",
                    quickFilter === item.key
                      ? "border-brand bg-[color:color-mix(in_srgb,var(--brand)_14%,transparent)] text-foreground"
                      : "border-border bg-background/70 text-muted-foreground hover:text-foreground",
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto p-3 sm:p-4">
          <p className="mb-2.5 font-mono text-[11px] text-muted-foreground">
            {filtered.length} skate{filtered.length === 1 ? "" : "s"}
          </p>

          {filtered.length > 0 ? (
            <ul className="space-y-2">
              {filtered.map((skate) => {
                const isBlocked = blockedSet.has(skate.slug);
                const isCurrent = skate.slug === replacingSlug;
                const fullName = getMouseSkateFullName(skate);
                const dims = getMouseSkateDimensionsSummary(skate);
                const surfaces = getMouseSkateSupportedSurfaces(skate);

                return (
                  <li key={skate.slug}>
                    <button
                      type="button"
                      disabled={isBlocked}
                      onClick={() => onSelect(skate.slug)}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-xl border p-2.5 text-left transition-colors",
                        isCurrent
                          ? "border-brand/60 bg-[color:color-mix(in_srgb,var(--brand)_10%,var(--card))]"
                          : isBlocked
                            ? "cursor-not-allowed border-border/60 bg-muted/25 opacity-60"
                            : "border-border bg-card/70 hover:border-foreground/25 hover:bg-card",
                      )}
                    >
                      <MouseSkateMedia skate={skate} size="sm" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-foreground">
                          {fullName}
                        </p>
                        <p className="mt-0.5 truncate font-mono text-[11px] text-muted-foreground">
                          {[
                            formatMouseSkateMaterial(skate.material),
                            formatMouseSkateShape(skate.shape),
                            dims.compact,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                        {surfaces.length > 0 ? (
                          <div className="mt-1.5 flex flex-wrap gap-1">
                            {surfaces.map((surface) => (
                              <span
                                key={surface.surface}
                                className={cn(
                                  "rounded border px-1.5 py-0.5 text-[10px] font-medium leading-none",
                                  getMouseSkateSurfaceFitClass(surface.fit),
                                )}
                              >
                                {surface.label}
                              </span>
                            ))}
                          </div>
                        ) : null}
                      </div>
                      <span className="shrink-0 text-[11px] font-medium text-muted-foreground">
                        {isCurrent ? (
                          <span className="text-brand-hover">Current</span>
                        ) : isBlocked ? (
                          "Selected"
                        ) : (
                          <Plus className="size-4 text-foreground" aria-hidden="true" />
                        )}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
              No mouse skates match your search and filter.
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

function MutedUnknown({ text = "Not yet verified" }: { text?: string }) {
  return <span className="text-xs italic text-muted-foreground">{text}</span>;
}

function SurfaceFitCell({
  fit,
  note,
}: {
  fit: MouseSkateSurfaceFit | null;
  note?: string | null;
}) {
  return (
    <div className="space-y-1.5">
      {fit ? (
        <span
          className={cn(
            "inline-flex rounded-md border px-2 py-0.5 text-xs font-medium capitalize leading-5",
            getMouseSkateSurfaceFitClass(fit),
          )}
        >
          {fit}
        </span>
      ) : (
        <MutedUnknown text="Unverified" />
      )}
      {note ? (
        <p className="text-xs leading-5 text-muted-foreground">{note}</p>
      ) : null}
    </div>
  );
}

function buildComparisonSections(skates: readonly MouseSkate[]): ComparisonSection[] {
  // 1. Key specifications
  const specRows: ComparisonRow[] = [
    buildRow(
      "material",
      "Contact material",
      skates.map((skate) => ({
        compareKey: normalizeCompareKey(skate.material),
        render: skate.material ? (
          <span className="font-medium">
            {formatMouseSkateMaterial(skate.material)}
          </span>
        ) : (
          <MutedUnknown text="Unknown" />
        ),
      })),
    ),
    buildRow(
      "shape",
      "Shape & compatibility",
      skates.map((skate) => {
        const shape = skate.shape ? formatMouseSkateShape(skate.shape) : null;
        const fit = formatMouseSkateCompatibility(
          getMouseSkateCompatibilityType(skate),
        );
        return {
          compareKey: normalizeCompareKey(skate.shape),
          render: !shape ? (
            <MutedUnknown text="Unknown" />
          ) : skate.shape === "mouse-specific" ? (
            <span>
              Full-size{" "}
              <span className="text-xs text-muted-foreground">· Mouse-specific</span>
            </span>
          ) : (
            <span>
              {shape} <span className="text-xs text-muted-foreground">· {fit}</span>
            </span>
          ),
        };
      }),
    ),
    buildRow(
      "footprint",
      "Dimensions",
      skates.map((skate) => {
        const dims = getMouseSkateDimensionsSummary(skate);
        const value =
          dims.footprint ??
          (skate.shape === "mouse-specific" ? "Per-mouse cut" : null);
        return {
          compareKey: normalizeCompareKey(value),
          render: value ? (
            <span className={dims.footprint ? "font-mono text-xs" : "text-sm"}>
              {value}
            </span>
          ) : (
            <MutedUnknown />
          ),
        };
      }),
    ),
    buildRow(
      "thickness",
      "Thickness",
      skates.map((skate) => {
        const dims = getMouseSkateDimensionsSummary(skate);
        return {
          compareKey: normalizeCompareKey(dims.thickness),
          render: dims.thickness ? (
            <span className="font-mono text-xs">{dims.thickness}</span>
          ) : (
            <MutedUnknown />
          ),
        };
      }),
    ),
    buildRow(
      "variants-pack",
      "Variants & pack qty",
      skates.map((skate) => {
        const dims = getMouseSkateDimensionsSummary(skate);
        const variantCount = skate.variants?.length ?? 0;
        const parts = [
          dims.quantity,
          variantCount > 1 ? `${variantCount} variants` : null,
        ].filter(Boolean);
        return {
          compareKey: normalizeCompareKey(parts.join(" | ")),
          render:
            parts.length > 0 ? (
              <span className="font-mono text-xs">{parts.join(" · ")}</span>
            ) : (
              <MutedUnknown />
            ),
        };
      }),
    ),
    buildRow(
      "colorways",
      "Colorways",
      skates.map((skate) => {
        const colors = Array.from(
          new Set(
            [
              ...(skate.colors ?? []),
              ...(skate.variants ?? []).map((v) => v.color ?? ""),
            ]
              .map((c) => formatMouseSkateColorName(c))
              .filter((c): c is string => Boolean(c)),
          ),
        );
        return {
          compareKey: normalizeCompareKey(colors.join(",")),
          render:
            colors.length > 0 ? (
              <span>{colors.join(", ")}</span>
            ) : (
              <MutedUnknown text="Not listed" />
            ),
        };
      }),
    ),
  ];

  // 2. Material & construction
  const constructionRows: ComparisonRow[] = [
    buildRow(
      "material-detail",
      "Material formulation",
      skates.map((skate) => ({
        compareKey: normalizeCompareKey(skate.materialDetail),
        render: skate.materialDetail ? (
          <span className="text-xs leading-5">{skate.materialDetail}</span>
        ) : (
          <MutedUnknown text="Not specified" />
        ),
      })),
    ),
    buildRow(
      "edge-profile",
      "Edge profile",
      skates.map((skate) => {
        const edge = formatMouseSkateEdgeProfile(skate.construction?.edgeProfile);
        return {
          compareKey: normalizeCompareKey(edge),
          render: edge ? <span>{edge}</span> : <MutedUnknown />,
        };
      }),
    ),
    buildRow(
      "damping",
      "Damping layer",
      skates.map((skate) => {
        const value = skate.construction?.dampingLayer ?? null;
        return {
          compareKey: normalizeCompareKey(value),
          render: value ? (
            <span>{value}</span>
          ) : (
            <span className="text-xs text-muted-foreground">None listed</span>
          ),
        };
      }),
    ),
    buildRow(
      "reinforcement",
      "Core reinforcement",
      skates.map((skate) => {
        const value = skate.construction?.coreReinforcement ?? null;
        return {
          compareKey: normalizeCompareKey(value),
          render: value ? (
            <span>{value}</span>
          ) : (
            <span className="text-xs text-muted-foreground">None listed</span>
          ),
        };
      }),
    ),
    buildRow(
      "surface-finish",
      "Surface finish",
      skates.map((skate) => {
        const raw = skate.construction?.surfaceFinish?.trim() ?? null;
        const value = raw ? raw.charAt(0).toUpperCase() + raw.slice(1) : null;
        return {
          compareKey: normalizeCompareKey(value),
          render: value ? <span>{value}</span> : <MutedUnknown text="Not listed" />,
        };
      }),
    ),
  ].filter((row) => row.hasAnyVerifiedValue || row.id === "edge-profile" || row.id === "damping");

  // 3. Surface compatibility
  const surfaceRows: ComparisonRow[] = [
    buildRow(
      "surface-cloth",
      "Cloth pads",
      skates.map((skate) => {
        const fit = getMouseSkateEffectiveSurfaceFit(skate, "cloth");
        return {
          compareKey: normalizeCompareKey(fit),
          render: (
            <SurfaceFitCell
              fit={fit}
              note={skate.performanceProfile?.clothSuitability}
            />
          ),
        };
      }),
    ),
    buildRow(
      "surface-hybrid",
      "Hybrid pads",
      skates.map((skate) => {
        const fit = getMouseSkateEffectiveSurfaceFit(skate, "hybrid");
        return {
          compareKey: normalizeCompareKey(fit),
          render: <SurfaceFitCell fit={fit} />,
        };
      }),
    ),
    buildRow(
      "surface-glass",
      "Glass pads",
      skates.map((skate) => {
        const fit = getMouseSkateEffectiveSurfaceFit(skate, "glass");
        return {
          compareKey: normalizeCompareKey(fit),
          render: (
            <SurfaceFitCell
              fit={fit}
              note={skate.performanceProfile?.glassSuitability}
            />
          ),
        };
      }),
    ),
    buildRow(
      "surface-plastic",
      "Plastic / hard pads",
      skates.map((skate) => {
        const fit = getMouseSkateEffectiveSurfaceFit(skate, "plastic");
        return {
          compareKey: normalizeCompareKey(fit),
          render: <SurfaceFitCell fit={fit} />,
        };
      }),
    ),
    buildRow(
      "surface-coated",
      "Coated pads",
      skates.map((skate) => {
        const fit =
          skate.surfaceFit?.coated && skate.surfaceFit.coated !== "unknown"
            ? skate.surfaceFit.coated
            : skate.specs?.discouragedSurfaces?.includes("coated")
              ? "avoid"
              : skate.specs?.recommendedSurfaces?.includes("coated")
                ? "good"
                : null;
        return {
          compareKey: normalizeCompareKey(fit),
          render: <SurfaceFitCell fit={fit} />,
        };
      }),
    ),
  ].filter(
    (row) =>
      row.hasAnyVerifiedValue ||
      row.id === "surface-cloth" ||
      row.id === "surface-glass",
  );

  // 4. Qualitative performance characteristics
  const perfTraits: Array<{
    id: string;
    label: string;
    pick: (s: MouseSkate) => string | null | undefined;
  }> = [
    { id: "glide", label: "Glide character", pick: (s) => s.performanceProfile?.glide },
    {
      id: "initial-friction",
      label: "Initial friction",
      pick: (s) => s.performanceProfile?.initialFriction,
    },
    {
      id: "dynamic-friction",
      label: "Dynamic friction",
      pick: (s) => s.performanceProfile?.dynamicFriction,
    },
    {
      id: "stopping",
      label: "Stopping control",
      pick: (s) => s.performanceProfile?.stoppingControl,
    },
    {
      id: "smoothness",
      label: "Smoothness",
      pick: (s) => s.performanceProfile?.smoothness,
    },
    {
      id: "break-in",
      label: "Break-in behavior",
      pick: (s) => s.performanceProfile?.breakIn,
    },
    {
      id: "durability",
      label: "Durability",
      pick: (s) => s.performanceProfile?.durability,
    },
    { id: "noise", label: "Noise", pick: (s) => s.performanceProfile?.noise },
  ];

  const performanceRows: ComparisonRow[] = [
    buildRow(
      "evidence-basis",
      "Evidence basis",
      skates.map((skate) => {
        const evidence = getMouseSkateEvidenceSummary(skate);
        return {
          compareKey: normalizeCompareKey(evidence.basis),
          render: (
            <Badge
              variant="outline"
              className={cn(
                "text-[11px]",
                evidence.needsIndependentReview
                  ? "border-[var(--fit-usable-border)] bg-[var(--fit-usable-bg)] text-[var(--fit-usable-fg)]"
                  : "text-muted-foreground",
              )}
            >
              {evidence.badgeLabel}
            </Badge>
          ),
        };
      }),
    ),
    ...perfTraits.map((trait) =>
      buildRow(
        trait.id,
        trait.label,
        skates.map((skate) => {
          const val = trait.pick(skate)?.trim() ?? null;
          return {
            compareKey: normalizeCompareKey(val),
            render: val ? (
              <span className="text-xs leading-5 text-foreground sm:text-sm">
                {val}
              </span>
            ) : (
              <MutedUnknown />
            ),
          };
        }),
        { showDiffBadge: false },
      ),
    ),
  ];

  // 5. Evidence, takeaways & caveats
  const evidenceRows: ComparisonRow[] = [
    buildRow(
      "best-for",
      "Where it makes sense",
      skates.map((skate) => {
        const list = skate.bestFor ?? [];
        return {
          compareKey: normalizeCompareKey(list.join("|")),
          render:
            list.length > 0 ? (
              <ul className="space-y-1.5 text-xs leading-5 text-foreground">
                {list.map((item) => (
                  <li key={item} className="flex items-start gap-1.5">
                    <Check
                      className="mt-0.5 size-3.5 shrink-0 text-[var(--fit-excellent-fg)]"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <MutedUnknown />
            ),
        };
      }),
      { showDiffBadge: false },
    ),
    buildRow(
      "avoid-if",
      "Limitations & trade-offs",
      skates.map((skate) => {
        const list = skate.avoidIf ?? [];
        return {
          compareKey: normalizeCompareKey(list.join("|")),
          render:
            list.length > 0 ? (
              <ul className="space-y-1.5 text-xs leading-5 text-muted-foreground">
                {list.map((item) => (
                  <li key={item} className="flex items-start gap-1.5">
                    <ShieldAlert
                      className="mt-0.5 size-3.5 shrink-0 text-[var(--fit-avoid-fg)]"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <MutedUnknown />
            ),
        };
      }),
      { showDiffBadge: false },
    ),
    buildRow(
      "community-summary",
      "Community & review notes",
      skates.map((skate) => ({
        compareKey: normalizeCompareKey(skate.communitySummary),
        render: skate.communitySummary ? (
          <p className="text-xs leading-5 text-muted-foreground">
            {skate.communitySummary}
          </p>
        ) : (
          <MutedUnknown text="Independent reviews still needed" />
        ),
      })),
      { showDiffBadge: false },
    ),
    buildRow(
      "caveats",
      "Caveats & sources",
      skates.map((skate) => {
        const evidence = getMouseSkateEvidenceSummary(skate);
        return {
          compareKey: normalizeCompareKey(
            `${skate.notes ?? ""}|${evidence.counts.total}|${evidence.needsIndependentReview}`,
          ),
          render: (
            <div className="space-y-2 text-xs leading-5">
              {skate.notes ? (
                <p className="rounded-md border border-[var(--fit-usable-border)] bg-[var(--fit-usable-bg)] px-2.5 py-1.5 text-[var(--fit-usable-fg)]">
                  {skate.notes}
                </p>
              ) : null}
              <div className="flex flex-wrap items-center gap-2 text-muted-foreground">
                <span className="font-mono text-[11px]">
                  {evidence.counts.total} source{evidence.counts.total === 1 ? "" : "s"}
                </span>
                <span>·</span>
                <Link
                  href={`/accessories/mouse-skates/${skate.slug}#sources-heading`}
                  className="font-medium text-brand-hover hover:text-foreground"
                >
                  Inspect sources →
                </Link>
              </div>
            </div>
          ),
        };
      }),
      { showDiffBadge: false },
    ),
  ];

  return [
    {
      id: "specs",
      title: "Specifications & form factor",
      subtitle: "Verified contact material, footprint, thickness, and pack variants.",
      rows: specRows,
    },
    {
      id: "construction",
      title: "Material & construction",
      subtitle: "Formulation, edge profiling, acoustic damping layers, and reinforcement.",
      rows: constructionRows,
    },
    {
      id: "surface",
      title: "Surface compatibility",
      subtitle: "Verified cloth, hybrid, glass, and hard mousepad suitability.",
      rows: surfaceRows,
    },
    {
      id: "performance",
      title: "Qualitative performance characteristics",
      subtitle:
        "Evidence-backed observations synthesized from manufacturer specs, independent reviews, and community reports. FragBasic has not physically tested these skates.",
      rows: performanceRows,
    },
    {
      id: "evidence",
      title: "Takeaways, evidence & caveats",
      subtitle: "Use-case fit, known trade-offs, community context, and source coverage.",
      rows: evidenceRows,
    },
  ];
}
