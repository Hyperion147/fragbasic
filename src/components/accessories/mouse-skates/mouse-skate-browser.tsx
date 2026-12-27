"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import Link from "@/components/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeftRight,
  Eye,
  Layers,
  RotateCcw,
  Search,
  SearchX,
  Shield,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";

import { MouseSkateMedia } from "@/components/accessories/mouse-skates/mouse-skate-media";
import { useMouseSkateCompareSelection } from "@/components/accessories/mouse-skates/use-mouse-skate-compare-selection";
import {
  CatalogQuerySync,
  replaceCatalogUrl,
} from "@/components/catalog-query-sync";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { IconTooltip, TableHeadLabel } from "@/components/ui/tooltip";
import {
  DEFAULT_MOUSE_SKATE_FILTERS,
  MOUSE_SKATE_ALL_FILTER,
  MOUSE_SKATE_COMPARE_LIMIT,
  buildMouseSkateCompareHref,
  filterAndSortMouseSkates,
  formatMouseSkateCompatibility,
  formatMouseSkateMaterial,
  formatMouseSkateShape,
  getMouseSkateCompatibilityType,
  getMouseSkateDimensionsSummary,
  getMouseSkateFacetOptions,
  getMouseSkateFullName,
  getMouseSkateIllustrationVisual,
  getMouseSkateSupportedSurfaces,
  getMouseSkateSurfaceFitClass,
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

  const brandOptions = useMemo(
    () => [
      { value: MOUSE_SKATE_ALL_FILTER, label: "All brands" },
      ...facets.brands.map((item) => ({
        value: item.value,
        label: item.label,
      })),
    ],
    [facets.brands],
  );

  const materialOptions = useMemo(
    () => [
      { value: MOUSE_SKATE_ALL_FILTER, label: "All materials" },
      ...facets.materials.map((item) => ({
        value: item.value,
        label: item.label,
      })),
    ],
    [facets.materials],
  );

  const shapeOptions = useMemo(
    () => [
      { value: MOUSE_SKATE_ALL_FILTER, label: "All shapes" },
      ...facets.shapes.map((item) => ({
        value: item.value,
        label: item.label,
      })),
    ],
    [facets.shapes],
  );

  const surfaceOptions = useMemo(
    () => [
      { value: MOUSE_SKATE_ALL_FILTER, label: "All surfaces" },
      ...facets.surfaces.map((item) => ({
        value: item.value,
        label: item.label,
      })),
    ],
    [facets.surfaces],
  );

  const compatibilityOptions = useMemo(
    () => [
      { value: MOUSE_SKATE_ALL_FILTER, label: "All fits" },
      ...facets.compatibilities.map((item) => ({
        value: item.value,
        label: item.label,
      })),
    ],
    [facets.compatibilities],
  );

  const compareLimitReached = selectedSlugs.length >= MOUSE_SKATE_COMPARE_LIMIT;

  return (
    <div
      className={cn(
        "space-y-6",
        selectedSkates.length > 0 && "pb-32 sm:pb-24",
      )}
    >
      <CatalogQuerySync onChange={syncQuery} />
      <Card className="border-border bg-card/90 p-4 shadow-lg shadow-black/5 sm:p-5">
        <div className="grid gap-4 lg:grid-cols-[minmax(220px,0.9fr)_minmax(280px,1fr)_auto] lg:items-end">
          <div className="min-w-0">
            <p className="text-sm text-muted-foreground">Filters</p>
            <h2 className="panel-title">
              Find skates by material, shape, and pad surface
            </h2>
          </div>
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">Search</p>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={filters.query}
                onChange={(event) => updateFilter("query", event.target.value)}
                placeholder="Search brand, model, material, or shape"
                className="pl-10"
                aria-label="Search mouse skates"
              />
            </div>
          </div>
          <div className="flex items-center gap-3 lg:justify-end">
            <p className="text-sm text-muted-foreground" aria-live="polite">
              {filteredSkates.length} skate{filteredSkates.length === 1 ? "" : "s"}
            </p>
            <IconTooltip label="Reset all filters" side="left">
              <Button
                variant="outline"
                size="icon-sm"
                onClick={resetFilters}
                aria-label="Reset all filters"
              >
                <RotateCcw className="size-4" />
              </Button>
            </IconTooltip>
          </div>
        </div>

        <div className="mt-4 lg:hidden">
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline" className="w-full justify-center">
                <SlidersHorizontal className="size-4" />
                Filter mouse skates
              </Button>
            </SheetTrigger>
            <SheetContent side="bottom" className="max-h-[82vh] rounded-t-2xl border-border">
              <SheetHeader className="px-4 pb-2 pt-5">
                <SheetTitle>Filter mouse skates</SheetTitle>
                <SheetDescription>
                  Tune the list by brand, material, shape, pad surface, fit, or ranking.
                </SheetDescription>
              </SheetHeader>
              <div className="overflow-y-auto px-4 pb-6">
                <div className="grid gap-6">
                  <MouseSkateFilterControls
                    filters={filters}
                    brandOptions={brandOptions}
                    materialOptions={materialOptions}
                    shapeOptions={shapeOptions}
                    surfaceOptions={surfaceOptions}
                    compatibilityOptions={compatibilityOptions}
                    updateFilter={updateFilter}
                  />
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>

        <div className="mt-6 hidden gap-4 lg:grid lg:grid-cols-3 xl:grid-cols-6">
          <MouseSkateFilterControls
            filters={filters}
            brandOptions={brandOptions}
            materialOptions={materialOptions}
            shapeOptions={shapeOptions}
            surfaceOptions={surfaceOptions}
            compatibilityOptions={compatibilityOptions}
            updateFilter={updateFilter}
          />
        </div>
      </Card>

      {filteredSkates.length > 0 ? (
        <div>
          <p className="mb-2 text-xs text-muted-foreground md:hidden">
            Swipe sideways to see every column.
          </p>
          <div
            role="region"
            aria-label="Mouse skate specifications"
            tabIndex={0}
            className="data-scroll-container relative min-w-0 max-w-full overflow-x-auto bg-card/35 shadow-[inset_0_1px_0_color-mix(in_srgb,var(--foreground)_5%,transparent)] [scrollbar-width:thin]"
          >
            <table className="data-table min-w-[1180px]">
              <thead>
                <tr>
                  <th className="w-[340px]">
                    <TableHeadLabel
                      icon={<Sparkles className="size-3.5" />}
                      label="Skate"
                      tooltip="Model, brand, and fit type"
                    />
                  </th>
                  <th>
                    <TableHeadLabel
                      icon={<Layers className="size-3.5" />}
                      label="Material"
                      tooltip="Contact material used on the pad"
                    />
                  </th>
                  <th>
                    <TableHeadLabel
                      icon={<Shield className="size-3.5" />}
                      label="Shape"
                      tooltip="Dot, donut, pill, or mouse-specific cut"
                    />
                  </th>
                  <th>
                    <TableHeadLabel
                      icon={<Layers className="size-3.5" />}
                      label="Thickness"
                      tooltip="Listed skate thickness"
                    />
                  </th>
                  <th>
                    <TableHeadLabel
                      icon={<Shield className="size-3.5" />}
                      label="Surfaces"
                      tooltip="Cloth, hybrid, glass, and plastic pad fit"
                    />
                  </th>
                  <th className="text-right">
                    <span className="sr-only">Compare and profile</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredSkates.map((skate) => (
                  <MouseSkateTableRow
                    key={skate.id}
                    skate={skate}
                    selectedForCompare={selectedSet.has(skate.slug)}
                    compareDisabled={compareLimitReached}
                    onToggleCompare={toggleCompare}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="rounded-md border border-dashed border-border bg-card/70 px-5 py-8 text-center">
          <div className="mx-auto max-w-xs space-y-3">
            <SearchX className="mx-auto size-8 text-muted-foreground" />
            <p className="panel-title text-foreground">
              No mouse skates match these filters
            </p>
            <p className="text-sm text-muted-foreground">
              Try a different search, material, shape, or surface filter, or start fresh.
            </p>
            <Button variant="outline" onClick={resetFilters}>
              <RotateCcw className="size-4" />
              Clear all filters
            </Button>
          </div>
        </div>
      )}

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

function MouseSkateTableRow({
  skate,
  selectedForCompare,
  compareDisabled,
  onToggleCompare,
}: {
  skate: MouseSkate;
  selectedForCompare: boolean;
  compareDisabled: boolean;
  onToggleCompare: (slug: string) => void;
}) {
  const fullName = getMouseSkateFullName(skate);
  const dimensions = getMouseSkateDimensionsSummary(skate);
  const supportedSurfaces = getMouseSkateSupportedSurfaces(skate);
  const compatibility = getMouseSkateCompatibilityType(skate);
  const detailHref = `/accessories/mouse-skates/${skate.slug}`;

  return (
    <tr>
      <td>
        <div className="flex items-center gap-4">
          <Link
            href={detailHref}
            className="relative block size-18 shrink-0 overflow-hidden bg-background/75 shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_5%,transparent)]"
            aria-label={`View ${fullName}`}
          >
            <MouseSkateMedia skate={skate} size="md" />
          </Link>
          <div className="min-w-0">
            <div className="flex flex-wrap gap-2">
              <Badge>
                {formatMouseSkateCompatibility(compatibility)}
              </Badge>
            </div>
            <Link
              href={detailHref}
              className="mt-2 block truncate text-lg font-semibold leading-6 text-foreground hover:text-primary"
            >
              {fullName}
            </Link>
            <p className="mt-1 truncate text-sm leading-5 text-muted-foreground">
              {skate.brand}
              {skate.series ? ` · ${skate.series}` : ""}
            </p>
          </div>
        </div>
      </td>
      <td>
        <p className="text-sm font-semibold leading-5 text-foreground">
          {formatMouseSkateMaterial(skate.material)}
        </p>
      </td>
      <td>
        <p className="text-sm font-semibold leading-5 text-foreground">
          {formatMouseSkateShape(skate.shape)}
        </p>
        {dimensions.footprint ? (
          <p className="text-sm leading-5 text-muted-foreground">
            {dimensions.footprint}
          </p>
        ) : null}
      </td>
      <td>
        <p className="font-mono text-sm text-foreground">
          {dimensions.thickness ?? "Not listed"}
        </p>
      </td>
      <td>
        <div className="flex max-w-[220px] flex-wrap gap-1.5">
          {supportedSurfaces.length > 0 ? (
            supportedSurfaces.map((item) => (
              <span
                key={item.surface}
                className={cn(
                  "inline-flex items-center rounded border px-1.5 py-0.5 text-[11px] font-medium leading-4",
                  getMouseSkateSurfaceFitClass(item.fit),
                )}
                title={`${item.label} pad compatibility: ${item.fit}`}
              >
                {item.label}
              </span>
            ))
          ) : (
            <span className="text-xs text-muted-foreground">Unverified</span>
          )}
        </div>
      </td>
      <td className="text-right">
        <div className="flex items-center justify-end gap-2">
          <Button
            type="button"
            size="sm"
            variant={selectedForCompare ? "secondary" : "outline"}
            aria-pressed={selectedForCompare}
            aria-label={
              selectedForCompare
                ? `Selected ${fullName} — remove from comparison`
                : compareDisabled
                  ? `Compare ${fullName} (maximum 3 skates selected)`
                  : `Compare ${fullName}`
            }
            disabled={compareDisabled && !selectedForCompare}
            onClick={() => onToggleCompare(skate.slug)}
            className="h-9 px-2.5 text-xs"
          >
            <ArrowLeftRight className="size-3.5" aria-hidden="true" />
            {selectedForCompare ? "Selected" : "Compare"}
          </Button>
          <IconTooltip label={`Open ${fullName} profile`} side="left">
            <Button size="icon-sm" variant="outline" asChild>
              <Link href={detailHref} aria-label={`Open ${fullName} profile`}>
                <Eye className="size-4" />
              </Link>
            </Button>
          </IconTooltip>
        </div>
      </td>
    </tr>
  );
}

function MouseSkateFilterControls({
  filters,
  brandOptions,
  materialOptions,
  shapeOptions,
  surfaceOptions,
  compatibilityOptions,
  updateFilter,
}: {
  filters: MouseSkateFilterState;
  brandOptions: Array<{ value: string; label: string }>;
  materialOptions: Array<{ value: string; label: string }>;
  shapeOptions: Array<{ value: string; label: string }>;
  surfaceOptions: Array<{ value: string; label: string }>;
  compatibilityOptions: Array<{ value: string; label: string }>;
  updateFilter: <K extends keyof MouseSkateFilterState>(
    key: K,
    value: MouseSkateFilterState[K],
  ) => void;
}) {
  return (
    <>
      <FilterSelect
        label="Brand"
        value={filters.brand}
        onValueChange={(value) => updateFilter("brand", value)}
        options={brandOptions}
      />
      <FilterSelect
        label="Material"
        value={filters.material}
        onValueChange={(value) => updateFilter("material", value)}
        options={materialOptions}
      />
      <FilterSelect
        label="Shape"
        value={filters.shape}
        onValueChange={(value) => updateFilter("shape", value)}
        options={shapeOptions}
      />
      <FilterSelect
        label="Pad surface"
        value={filters.surface}
        onValueChange={(value) => updateFilter("surface", value)}
        options={surfaceOptions}
      />
      <FilterSelect
        label="Fit"
        value={filters.compatibility}
        onValueChange={(value) => updateFilter("compatibility", value)}
        options={compatibilityOptions}
      />
      <FilterSelect
        label="Sort"
        value={filters.sort}
        onValueChange={(value) => updateFilter("sort", value as MouseSkateSortKey)}
        options={SORT_OPTIONS}
      />
    </>
  );
}

function FilterSelect({
  label,
  value,
  onValueChange,
  options,
}: {
  label: string;
  value: string;
  onValueChange: (next: string) => void;
  options: ReadonlyArray<{ value: string; label: string }>;
}) {
  const selectedLabel =
    options.find((option) => option.value === value)?.label ?? options[0]?.label;

  return (
    <div className="space-y-2">
      <p className="text-xs font-medium uppercase tracking-[0.16em] text-muted-foreground">
        {label}
      </p>
      <Select value={value} onValueChange={onValueChange}>
        <SelectTrigger aria-label={label}>
          <span className="truncate">{selectedLabel}</span>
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
