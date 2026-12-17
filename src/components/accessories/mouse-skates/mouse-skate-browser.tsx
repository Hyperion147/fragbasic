"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeftRight,
  RotateCcw,
  Search,
  SearchX,
  SlidersHorizontal,
  X,
} from "lucide-react";

import { MouseSkateCard } from "@/components/accessories/mouse-skates/mouse-skate-card";
import { useMouseSkateCompareSelection } from "@/components/accessories/mouse-skates/use-mouse-skate-compare-selection";
import {
  CatalogQuerySync,
  replaceCatalogUrl,
} from "@/components/catalog-query-sync";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  DEFAULT_MOUSE_SKATE_FILTERS,
  MOUSE_SKATE_ALL_FILTER,
  MOUSE_SKATE_COMPARE_LIMIT,
  MOUSE_SKATE_UNKNOWN_FILTER,
  buildMouseSkateCompareHref,
  filterAndSortMouseSkates,
  formatMouseSkateCompatibility,
  formatMouseSkateMaterial,
  formatMouseSkateShape,
  formatMouseSkateSurface,
  getMouseSkateFacetOptions,
  getMouseSkateFullName,
  getMouseSkateIllustrationVisual,
  parseMouseSkateFiltersFromParams,
  serializeMouseSkateFiltersToParams,
  type MouseSkateFilterState,
  type MouseSkateSortKey,
} from "@/lib/accessories/mouse-skates";
import { cn } from "@/lib/utils";
import type { MouseSkate } from "@/types/accessory";

const SORT_OPTIONS: ReadonlyArray<{ value: MouseSkateSortKey; label: string }> = [
  { value: "name-asc", label: "Name (A–Z)" },
  { value: "name-desc", label: "Name (Z–A)" },
  { value: "brand-asc", label: "Brand (A–Z)" },
  { value: "thickness-asc", label: "Thickness (Thin → Thick)" },
  { value: "thickness-desc", label: "Thickness (Thick → Thin)" },
];

type ActiveChip = {
  key: keyof MouseSkateFilterState;
  label: string;
  onRemove: () => void;
};

export function MouseSkateBrowser({ skates }: { skates: MouseSkate[] }) {
  const pathname = usePathname();
  const [filters, setFilters] = useState<MouseSkateFilterState>(
    DEFAULT_MOUSE_SKATE_FILTERS,
  );
  const lastAbsorbedCompareParam = useRef<string | null>(null);

  const skateBySlug = useMemo(
    () => new Map(skates.map((skate) => [skate.slug, skate])),
    [skates],
  );
  const validSlugSet = useMemo(() => new Set(skateBySlug.keys()), [skateBySlug]);

  const {
    selectedSlugs,
    setSelectedSlugs,
    toggleSlug: toggleCompare,
    clearSlugs: clearCompare,
  } = useMouseSkateCompareSelection(validSlugSet);

  const syncQuery = useCallback(
    (params: URLSearchParams) => {
      setFilters(parseMouseSkateFiltersFromParams(params));
      const rawCompare = params.get("compare");
      if (rawCompare && rawCompare !== lastAbsorbedCompareParam.current) {
        lastAbsorbedCompareParam.current = rawCompare;
        const valid = Array.from(
          new Set(
            rawCompare
              .split(",")
              .map((slug) => slug.trim())
              .filter((slug) => skateBySlug.has(slug)),
          ),
        ).slice(0, MOUSE_SKATE_COMPARE_LIMIT);
        if (valid.length > 0) {
          setSelectedSlugs(valid);
        }
      }
    },
    [setSelectedSlugs, skateBySlug],
  );

  const facets = useMemo(() => getMouseSkateFacetOptions(skates), [skates]);
  const filteredSkates = useMemo(
    () => filterAndSortMouseSkates(skates, filters),
    [skates, filters],
  );

  const selectedSkates = useMemo(
    () =>
      selectedSlugs
        .map((slug) => skateBySlug.get(slug))
        .filter((skate): skate is MouseSkate => Boolean(skate)),
    [selectedSlugs, skateBySlug],
  );

  const selectedSet = useMemo(() => new Set(selectedSlugs), [selectedSlugs]);

  const applyFilters = useCallback(
    (next: MouseSkateFilterState) => {
      setFilters(next);
      const serialized = serializeMouseSkateFiltersToParams(next).toString();
      replaceCatalogUrl(serialized ? `${pathname}?${serialized}` : pathname);
    },
    [pathname],
  );

  const updateFilter = useCallback(
    <K extends keyof MouseSkateFilterState>(
      key: K,
      value: MouseSkateFilterState[K],
    ) => {
      applyFilters({ ...filters, [key]: value });
    },
    [applyFilters, filters],
  );

  const resetFilters = useCallback(() => {
    applyFilters(DEFAULT_MOUSE_SKATE_FILTERS);
  }, [applyFilters]);

  const activeFilterCount = [
    filters.brand !== MOUSE_SKATE_ALL_FILTER,
    filters.material !== MOUSE_SKATE_ALL_FILTER,
    filters.shape !== MOUSE_SKATE_ALL_FILTER,
    filters.surface !== MOUSE_SKATE_ALL_FILTER,
    filters.compatibility !== MOUSE_SKATE_ALL_FILTER,
  ].filter(Boolean).length;

  const activeChips: ActiveChip[] = [];
  if (filters.query.trim()) {
    activeChips.push({
      key: "query",
      label: `Search: "${filters.query.trim()}"`,
      onRemove: () => updateFilter("query", ""),
    });
  }
  if (filters.brand !== MOUSE_SKATE_ALL_FILTER) {
    activeChips.push({
      key: "brand",
      label: `Brand: ${filters.brand}`,
      onRemove: () => updateFilter("brand", MOUSE_SKATE_ALL_FILTER),
    });
  }
  if (filters.material !== MOUSE_SKATE_ALL_FILTER) {
    activeChips.push({
      key: "material",
      label: `Material: ${
        filters.material === MOUSE_SKATE_UNKNOWN_FILTER
          ? "Unknown"
          : formatMouseSkateMaterial(filters.material)
      }`,
      onRemove: () => updateFilter("material", MOUSE_SKATE_ALL_FILTER),
    });
  }
  if (filters.shape !== MOUSE_SKATE_ALL_FILTER) {
    activeChips.push({
      key: "shape",
      label: `Shape: ${
        filters.shape === MOUSE_SKATE_UNKNOWN_FILTER
          ? "Unknown"
          : formatMouseSkateShape(filters.shape)
      }`,
      onRemove: () => updateFilter("shape", MOUSE_SKATE_ALL_FILTER),
    });
  }
  if (filters.surface !== MOUSE_SKATE_ALL_FILTER) {
    activeChips.push({
      key: "surface",
      label: `Surface: ${formatMouseSkateSurface(filters.surface)}`,
      onRemove: () => updateFilter("surface", MOUSE_SKATE_ALL_FILTER),
    });
  }
  if (filters.compatibility !== MOUSE_SKATE_ALL_FILTER) {
    activeChips.push({
      key: "compatibility",
      label: `Fit: ${formatMouseSkateCompatibility(filters.compatibility)}`,
      onRemove: () => updateFilter("compatibility", MOUSE_SKATE_ALL_FILTER),
    });
  }

  const hasActiveFilters = activeChips.length > 0;
  const isFiltered = hasActiveFilters || filteredSkates.length !== skates.length;
  const compareLimitReached = selectedSlugs.length >= MOUSE_SKATE_COMPARE_LIMIT;

  const brandOptions = useMemo(
    () => [
      { value: MOUSE_SKATE_ALL_FILTER, label: "All brands" },
      ...facets.brands.map((item) => ({
        value: item.value,
        label: `${item.label} (${item.count})`,
        shortLabel: item.label,
      })),
    ],
    [facets.brands],
  );

  const materialOptions = useMemo(
    () => [
      { value: MOUSE_SKATE_ALL_FILTER, label: "All materials" },
      ...facets.materials.map((item) => ({
        value: item.value,
        label: `${item.label} (${item.count})`,
        shortLabel: item.label,
      })),
    ],
    [facets.materials],
  );

  const shapeOptions = useMemo(
    () => [
      { value: MOUSE_SKATE_ALL_FILTER, label: "All shapes" },
      ...facets.shapes.map((item) => ({
        value: item.value,
        label: `${item.label} (${item.count})`,
        shortLabel: item.label,
      })),
    ],
    [facets.shapes],
  );

  const surfaceOptions = useMemo(
    () => [
      { value: MOUSE_SKATE_ALL_FILTER, label: "All surfaces" },
      ...facets.surfaces.map((item) => ({
        value: item.value,
        label: `${item.label} (${item.count})`,
        shortLabel: item.label,
      })),
    ],
    [facets.surfaces],
  );

  const compatibilityOptions = useMemo(
    () => [
      { value: MOUSE_SKATE_ALL_FILTER, label: "All fits" },
      ...facets.compatibilities.map((item) => ({
        value: item.value,
        label: `${item.label} (${item.count})`,
        shortLabel: item.label,
      })),
    ],
    [facets.compatibilities],
  );

  return (
    <div
      className={cn(
        "space-y-5",
        selectedSkates.length > 0 && "pb-32 sm:pb-24",
      )}
    >
      <CatalogQuerySync onChange={syncQuery} />

      {/* Discovery Toolbar */}
      <section
        aria-label="Search and filter mouse skates"
        className="rounded-xl border border-border bg-card/65 p-3 sm:p-4"
      >
        {/* Row 1: Search + Sort + Result count (desktop) */}
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              value={filters.query}
              onChange={(event) => updateFilter("query", event.target.value)}
              placeholder="Search brand, model, material, shape, or thickness..."
              className="h-10 pl-9 pr-9"
              aria-label="Search mouse skates"
            />
            {filters.query ? (
              <button
                type="button"
                onClick={() => updateFilter("query", "")}
                aria-label="Clear search"
                className="absolute top-1/2 right-2 inline-flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          {/* Mobile: Filter sheet trigger + Sort side-by-side */}
          <div className="grid grid-cols-2 gap-2.5 lg:hidden">
            <Sheet>
              <SheetTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  className="h-10 w-full justify-center gap-2"
                >
                  <SlidersHorizontal className="size-4" aria-hidden="true" />
                  <span>Filters</span>
                  {activeFilterCount > 0 ? (
                    <span className="inline-flex size-5 items-center justify-center rounded-full bg-brand text-[11px] font-semibold text-primary-foreground">
                      {activeFilterCount}
                    </span>
                  ) : null}
                </Button>
              </SheetTrigger>
              <SheetContent
                side="bottom"
                className="max-h-[85dvh] rounded-t-2xl border-border"
              >
                <SheetHeader className="border-b border-border px-5 pb-3 pt-5">
                  <SheetTitle>Filter mouse skates</SheetTitle>
                  <SheetDescription>
                    Filter by verified brand, material, shape, pad surface, or fit.
                  </SheetDescription>
                </SheetHeader>
                <div className="grid gap-4 overflow-y-auto px-5 py-4">
                  <FilterSelectField
                    label="Brand"
                    value={filters.brand}
                    onValueChange={(value) => updateFilter("brand", value)}
                    options={brandOptions}
                  />
                  <FilterSelectField
                    label="Material"
                    value={filters.material}
                    onValueChange={(value) => updateFilter("material", value)}
                    options={materialOptions}
                  />
                  <FilterSelectField
                    label="Shape"
                    value={filters.shape}
                    onValueChange={(value) => updateFilter("shape", value)}
                    options={shapeOptions}
                  />
                  <FilterSelectField
                    label="Pad surface"
                    value={filters.surface}
                    onValueChange={(value) => updateFilter("surface", value)}
                    options={surfaceOptions}
                  />
                  <FilterSelectField
                    label="Compatibility"
                    value={filters.compatibility}
                    onValueChange={(value) =>
                      updateFilter("compatibility", value)
                    }
                    options={compatibilityOptions}
                  />
                </div>
                <SheetFooter className="flex-row items-center gap-2.5 border-t border-border px-5 py-3.5">
                  {hasActiveFilters ? (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={resetFilters}
                      className="h-10 flex-1"
                    >
                      Clear all
                    </Button>
                  ) : null}
                  <SheetClose asChild>
                    <Button type="button" className="h-10 flex-1">
                      Show {filteredSkates.length} skate
                      {filteredSkates.length === 1 ? "" : "s"}
                    </Button>
                  </SheetClose>
                </SheetFooter>
              </SheetContent>
            </Sheet>

            <CompactSelect
              ariaLabel="Sort mouse skates"
              prefix="Sort"
              value={filters.sort}
              onValueChange={(value) =>
                updateFilter("sort", value as MouseSkateSortKey)
              }
              options={SORT_OPTIONS}
            />
          </div>

          {/* Desktop: Sort + count */}
          <div className="hidden items-center gap-3 lg:flex">
            <div className="w-[220px]">
              <CompactSelect
                ariaLabel="Sort mouse skates"
                prefix="Sort"
                value={filters.sort}
                onValueChange={(value) =>
                  updateFilter("sort", value as MouseSkateSortKey)
                }
                options={SORT_OPTIONS}
              />
            </div>
            <p
              className="shrink-0 whitespace-nowrap font-mono text-xs text-muted-foreground"
              aria-live="polite"
            >
              {isFiltered
                ? `${filteredSkates.length} of ${skates.length}`
                : `${skates.length} skate${skates.length === 1 ? "" : "s"}`}
            </p>
          </div>
        </div>

        {/* Row 2: Desktop inline filter selects */}
        <div className="mt-2.5 hidden grid-cols-5 gap-2.5 lg:grid">
          <CompactSelect
            ariaLabel="Filter by brand"
            prefix="Brand"
            value={filters.brand}
            onValueChange={(value) => updateFilter("brand", value)}
            options={brandOptions}
          />
          <CompactSelect
            ariaLabel="Filter by material"
            prefix="Material"
            value={filters.material}
            onValueChange={(value) => updateFilter("material", value)}
            options={materialOptions}
          />
          <CompactSelect
            ariaLabel="Filter by shape"
            prefix="Shape"
            value={filters.shape}
            onValueChange={(value) => updateFilter("shape", value)}
            options={shapeOptions}
          />
          <CompactSelect
            ariaLabel="Filter by mousepad surface compatibility"
            prefix="Surface"
            value={filters.surface}
            onValueChange={(value) => updateFilter("surface", value)}
            options={surfaceOptions}
          />
          <CompactSelect
            ariaLabel="Filter by compatibility type"
            prefix="Fit"
            value={filters.compatibility}
            onValueChange={(value) => updateFilter("compatibility", value)}
            options={compatibilityOptions}
          />
        </div>

        {/* Mobile result count + Active filter chips (all viewports) */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 lg:mt-0">
          <p
            className="font-mono text-xs text-muted-foreground lg:hidden"
            aria-live="polite"
          >
            {isFiltered
              ? `Showing ${filteredSkates.length} of ${skates.length} skates`
              : `${skates.length} skate${skates.length === 1 ? "" : "s"}`}
          </p>

          {hasActiveFilters ? (
            <div className="flex w-full flex-wrap items-center gap-1.5 lg:mt-3 lg:border-t lg:border-border/70 lg:pt-3">
              {activeChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={chip.onRemove}
                  className="inline-flex h-7 items-center gap-1.5 rounded-md border border-border bg-background/85 px-2.5 text-xs font-medium text-foreground transition-colors hover:border-foreground/30 hover:bg-muted"
                >
                  <span className="max-w-[200px] truncate">{chip.label}</span>
                  <X className="size-3 text-muted-foreground" aria-hidden="true" />
                </button>
              ))}
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={resetFilters}
                className="h-7 gap-1 px-2 text-xs text-muted-foreground hover:text-foreground"
              >
                <RotateCcw className="size-3" aria-hidden="true" />
                Clear all
              </Button>
            </div>
          ) : null}
        </div>
      </section>

      {/* Catalog Grid or Empty State */}
      {filteredSkates.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredSkates.map((skate) => (
            <MouseSkateCard
              key={skate.id}
              skate={skate}
              selectedForCompare={selectedSet.has(skate.slug)}
              compareDisabled={compareLimitReached}
              onToggleCompare={toggleCompare}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-border bg-card/55 px-5 py-12 text-center">
          <div className="mx-auto max-w-sm space-y-3">
            <SearchX
              className="mx-auto size-8 text-muted-foreground"
              aria-hidden="true"
            />
            <h2 className="font-heading text-base font-semibold text-foreground">
              No mouse skates match these filters
            </h2>
            <p className="text-sm text-muted-foreground">
              Try clearing one of the active filters or searching with a broader term.
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={resetFilters}
              className="mt-1"
            >
              <RotateCcw className="size-4" aria-hidden="true" />
              Clear all filters
            </Button>
          </div>
        </div>
      )}

      {/* Sticky Comparison Dock */}
      {selectedSkates.length > 0 ? (
        <MouseSkateCompareDock
          skates={selectedSkates}
          onRemove={toggleCompare}
          onClear={clearCompare}
        />
      ) : null}
    </div>
  );
}

type SelectOption = {
  value: string;
  label: string;
  shortLabel?: string;
};

function CompactSelect({
  ariaLabel,
  prefix,
  value,
  onValueChange,
  options,
}: {
  ariaLabel: string;
  prefix: string;
  value: string;
  onValueChange: (next: string) => void;
  options: ReadonlyArray<SelectOption>;
}) {
  const selected = options.find((option) => option.value === value);
  const displayLabel = selected?.shortLabel ?? selected?.label ?? options[0]?.label;
  const isFiltered = value !== MOUSE_SKATE_ALL_FILTER && prefix !== "Sort";

  return (
    <Select value={value} onValueChange={onValueChange}>
      <SelectTrigger
        aria-label={ariaLabel}
        className={cn(
          "h-10 w-full text-xs sm:text-sm",
          isFiltered &&
            "border-brand/50 bg-[color:color-mix(in_srgb,var(--brand)_8%,var(--background))]",
        )}
      >
        <span className="flex min-w-0 items-center gap-1.5 truncate">
          <span className="shrink-0 text-xs text-muted-foreground">
            {prefix}:
          </span>
          <span className="truncate font-medium text-foreground">
            {displayLabel}
          </span>
        </span>
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function FilterSelectField({
  label,
  value,
  onValueChange,
  options,
}: {
  label: string;
  value: string;
  onValueChange: (next: string) => void;
  options: ReadonlyArray<SelectOption>;
}) {
  const selected = options.find((option) => option.value === value);

  return (
    <div className="space-y-1.5">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <Select value={value} onValueChange={onValueChange}>
        <SelectTrigger aria-label={label} className="h-10 w-full">
          <span className="truncate">{selected?.label ?? options[0]?.label}</span>
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function MouseSkateCompareDock({
  skates,
  onRemove,
  onClear,
}: {
  skates: MouseSkate[];
  onRemove: (slug: string) => void;
  onClear: () => void;
}) {
  const compareHref = buildMouseSkateCompareHref(
    skates.map((skate) => skate.slug),
  );

  return (
    <aside
      aria-label="Selected skates for comparison"
      className="fixed inset-x-3 bottom-3 z-40 mx-auto max-w-5xl rounded-xl border border-border bg-popover/95 p-3 shadow-2xl shadow-black/25 backdrop-blur-md sm:inset-x-6 sm:bottom-4 sm:p-3.5"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-semibold text-foreground">
              {skates.length} / {MOUSE_SKATE_COMPARE_LIMIT} selected
            </span>
            {skates.length === 1 ? (
              <span className="text-xs text-muted-foreground">
                Pick 1–2 more for a side-by-side matchup
              </span>
            ) : null}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {skates.map((skate) => {
              const visual = getMouseSkateIllustrationVisual(skate);
              const fullName = getMouseSkateFullName(skate);

              return (
                <span
                  key={skate.slug}
                  className="inline-flex max-w-full items-center gap-1.5 rounded-md border border-border bg-background/85 py-1 pl-2 pr-1 text-xs text-foreground"
                >
                  <span
                    className="size-2.5 shrink-0 rounded-full border border-foreground/25"
                    style={{ backgroundColor: visual.primaryHex }}
                    aria-hidden="true"
                  />
                  <span className="max-w-[165px] truncate font-medium sm:max-w-[210px]">
                    {fullName}
                  </span>
                  <button
                    type="button"
                    onClick={() => onRemove(skate.slug)}
                    aria-label={`Remove ${fullName} from comparison`}
                    className="inline-flex size-6 shrink-0 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    <X className="size-3.5" aria-hidden="true" />
                  </button>
                </span>
              );
            })}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClear}
            className="h-9 text-xs text-muted-foreground hover:text-foreground"
          >
            Clear
          </Button>
          <Button size="sm" asChild className="h-9 flex-1 sm:flex-none">
            <Link href={compareHref}>
              <ArrowLeftRight className="size-3.5" aria-hidden="true" />
              {skates.length === 1
                ? "Open compare"
                : `Compare ${skates.length} skates`}
            </Link>
          </Button>
        </div>
      </div>
    </aside>
  );
}
