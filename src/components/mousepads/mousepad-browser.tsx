"use client";

import { RegionalPrice } from "@/components/regional-price";
import { useCallback, useMemo, useState } from "react";
import Image from "@/components/optimized-image";
import Link from "@/components/link";
import { usePathname } from "next/navigation";
import { CatalogQuerySync, replaceCatalogUrl } from "@/components/catalog-query-sync";

import { MetricCell } from "@/components/data-display";
import { MousepadCard } from "@/components/mousepads/mousepad-card";
import { MousepadFilters } from "@/components/mousepads/mousepad-filters";
import {
  ALL_FILTER_VALUE,
  filterMousepads,
  formatFeelLabel,
  formatMousepadValue,
  getDefaultMousepadFilters,
  getMousepadAvailabilityOptions,
  getMousepadSurfaceOptions,
  type MousepadCategory,
  type MousepadFilters as MousepadFilterState,
} from "@/lib/mousepads";
import type { ListedPad } from "@/lib/mousepads/listed";
import {
  Crosshair,
  Eye,
  Gauge,
  Layers,
  MapPin,
  RotateCcw,
  SearchX,
  Shield,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { getMousepadFullName } from "@/lib/mousepads";
import { Badge } from "@/components/ui/badge";
import { IconTooltip, TableHeadLabel } from "@/components/ui/tooltip";

type Props = {
  mousepads: ListedPad[];
  brands?: Array<{ label: string; value: string }>;
  categories: Array<{ label: string; value: MousepadCategory }>;
  initialCategory?: MousepadCategory;
  catalog?: "mousepads" | "glasspads";
  latestAddedSlugs?: readonly string[];
};

export function MousepadBrowser({
  mousepads,
  brands,
  categories,
  initialCategory,
  catalog = "mousepads",
  latestAddedSlugs = [],
}: Props) {
  const pathname = usePathname();
  const [filters, setFilters] = useState<MousepadFilterState>(() =>
    getInitialMousepadFilters(new URLSearchParams(), initialCategory)
  );
  const [query, setQuery] = useState("");

  const syncQuery = useCallback((params: URLSearchParams) => {
    setFilters(getInitialMousepadFilters(params, initialCategory));
    setQuery(params.get("q") ?? "");
  }, [initialCategory]);

  const handleReset = () => {
    setFilters(getDefaultMousepadFilters());
    setQuery("");
    replaceCatalogUrl(pathname);
  };

  const updateUrl = (nextFilters: MousepadFilterState, nextQuery: string) => {
    const defaults = getDefaultMousepadFilters();
    const params = new URLSearchParams();

    if (nextQuery.trim()) params.set("q", nextQuery);
    if (nextFilters.brand !== defaults.brand) params.set("brand", nextFilters.brand);
    if (catalog !== "glasspads" && nextFilters.category !== defaults.category) {
      params.set("category", nextFilters.category);
    }
    if (catalog !== "glasspads" && nextFilters.surface !== defaults.surface) {
      params.set("surface", nextFilters.surface);
    }
    if (nextFilters.indiaAvailability !== defaults.indiaAvailability) {
      params.set("availability", nextFilters.indiaAvailability);
    }
    if (nextFilters.sort !== defaults.sort) params.set("sort", nextFilters.sort);

    const serialized = params.toString();
    replaceCatalogUrl(serialized ? `${pathname}?${serialized}` : pathname);
  };

  const handleFiltersChange = (next: MousepadFilterState) => {
    setFilters(next);
    updateUrl(next, query);
  };

  const handleQueryChange = (next: string) => {
    setQuery(next);
    updateUrl(filters, next);
  };

  const filteredMousepads = useMemo(() => {
    const visible = filterMousepads(mousepads, filters);
    const normalizedQuery = query.trim().toLowerCase();
    const latestOrder = new Map(
      latestAddedSlugs.map((slug, index) => [slug, index])
    );
    const shouldPinLatest =
      normalizedQuery.length === 0 &&
      filters.brand === ALL_FILTER_VALUE &&
      filters.category === ALL_FILTER_VALUE &&
      filters.surface === ALL_FILTER_VALUE &&
      filters.indiaAvailability === ALL_FILTER_VALUE;

    if (!normalizedQuery) {
      return shouldPinLatest ? pinLatestMousepads(visible, latestOrder) : visible;
    }

    return visible
      .filter((pad) =>
        [getMousepadFullName(pad), pad.brand, pad.series ?? "", pad.surface]
          .join(" ")
          .toLowerCase()
          .includes(normalizedQuery)
      );
  }, [filters, latestAddedSlugs, mousepads, query]);

  const latestAddedSlugSet = useMemo(
    () => new Set(latestAddedSlugs),
    [latestAddedSlugs]
  );
  const isDefaultBrowse =
    !query.trim() &&
    filters.brand === ALL_FILTER_VALUE &&
    filters.category === ALL_FILTER_VALUE &&
    filters.surface === ALL_FILTER_VALUE &&
    filters.indiaAvailability === ALL_FILTER_VALUE &&
    filters.sort === getDefaultMousepadFilters().sort;
  const latestMousepads = useMemo(
    () =>
      latestAddedSlugs
        .map((slug) => mousepads.find((pad) => pad.slug === slug))
        .filter((pad): pad is ListedPad => Boolean(pad)),
    [latestAddedSlugs, mousepads],
  );
  const showFeatured = isDefaultBrowse && latestMousepads.length > 0 && latestMousepads.length < filteredMousepads.length;
  const tableMousepads = showFeatured
    ? filteredMousepads.filter((pad) => !latestAddedSlugSet.has(pad.slug))
    : filteredMousepads;

  return (
    <div className="space-y-6">
      <CatalogQuerySync onChange={syncQuery} />
      <MousepadFilters
        brands={brands}
        categories={categories}
        surfaces={getMousepadSurfaceOptions(mousepads)}
        availability={getMousepadAvailabilityOptions(mousepads)}
        resultCount={filteredMousepads.length}
        value={filters}
        query={query}
        catalog={catalog}
        onChange={handleFiltersChange}
        onQueryChange={handleQueryChange}
        onReset={handleReset}
      />

      {showFeatured ? (
        <section aria-label={catalog === "glasspads" ? "Latest glasspads" : "Latest mousepads"}>
          <div className="">
            {latestMousepads.map((pad) => (
              <div key={pad.slug}>
                <MousepadCard pad={pad} featured />
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {filteredMousepads.length > 0 ? (
        tableMousepads.length > 0 ? (
          <div>
          <p className="mb-2 text-xs text-muted-foreground md:hidden">Swipe sideways to see every column.</p>
          <div role="region" aria-label={catalog === "glasspads" ? "Glasspad specifications" : "Mousepad specifications"} tabIndex={0} className="data-scroll-container relative min-w-0 max-w-full overflow-x-auto bg-card/35 shadow-[inset_0_1px_0_color-mix(in_srgb,var(--foreground)_5%,transparent)] [scrollbar-width:thin]">
          <table className="data-table min-w-[1280px]">
            <thead>
              <tr>
                <th className="w-[340px]">
                  <TableHeadLabel
                    icon={<Crosshair className="size-3.5" />}
                    label={catalog === "glasspads" ? "Glasspad" : "Mousepad"}
                    tooltip="Model, category, and primary game fit"
                  />
                </th>
                <th>
                  <TableHeadLabel
                    icon={<Layers className="size-3.5" />}
                    label="Surface"
                    tooltip="Surface material, softness, and base construction"
                  />
                </th>
                <th>
                  <TableHeadLabel
                    icon={<Gauge className="size-3.5" />}
                    label="Glide"
                    tooltip="How fast the pad feels during broad movement"
                  />
                </th>
                <th>
                  <TableHeadLabel
                    icon={<Shield className="size-3.5" />}
                    label="Control"
                    tooltip="How planted the pad feels while aiming"
                  />
                </th>
                <th>
                  <TableHeadLabel
                    icon={<Shield className="size-3.5" />}
                    label="Stop"
                    tooltip="Stopping power for flicks and final corrections"
                  />
                </th>
                <th>
                  <TableHeadLabel
                    icon={<Sparkles className="size-3.5" />}
                    label="Correct"
                    tooltip="Ease of micro-adjustments after the first movement"
                  />
                </th>
                <th>
                  <TableHeadLabel
                    icon={<MapPin className="size-3.5" />}
                    label="India"
                    tooltip="India availability and approximate local pricing"
                  />
                </th>
                <th className="text-right">
                  <span className="sr-only">Profile</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {tableMousepads.map((pad) => (
                <MousepadTableRow
                  key={pad.slug}
                  pad={pad}
                  isLatestAdded={latestAddedSlugSet.has(pad.slug)}
                />
              ))}
            </tbody>
          </table>
          </div>
          </div>
        ) : null
      ) : (
        <div className="rounded-md border border-dashed border-border bg-card/70 px-5 py-8 text-center">
          <div className="mx-auto max-w-xs space-y-3">
            <SearchX className="mx-auto size-8 text-muted-foreground" />
            <p className="panel-title text-foreground">
              {catalog === "glasspads"
                ? "No glasspads match these filters"
                : "No mousepads match these filters"}
            </p>
            <p className="text-sm text-muted-foreground">
              {catalog === "glasspads"
                ? "Try a different search, brand, or availability filter, or start fresh."
                : "Try adjusting the search or feel, surface, and availability filters, or start fresh."}
            </p>
            <Button variant="outline" onClick={handleReset}>
              <RotateCcw className="size-4" />
              Clear all filters
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function MousepadTableRow({
  pad,
  isLatestAdded,
}: {
  pad: ListedPad;
  isLatestAdded: boolean;
}) {
  const fullName = getMousepadFullName(pad);

  return (
    <tr className="cv-auto-row">
      <td>
        <div className="flex items-center gap-4">
          <Link
            href={`/mousepads/${pad.slug}`}
            className="relative block size-18 shrink-0 overflow-hidden bg-background/75 shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_5%,transparent)]"
          >
            <Image
              src={pad.images.main}
              alt={fullName}
              width={72}
              height={72}
              sizes="72px"
              decoding="async"
              className="size-full object-contain p-2"
            />
          </Link>
          <div className="min-w-0">
            <div className="flex flex-wrap gap-2">
              <Badge className="text-black">
                {formatMousepadValue(pad.category)}
              </Badge>
              {isLatestAdded ? <Badge variant="outline">Latest</Badge> : null}
            </div>
            <Link
              href={`/mousepads/${pad.slug}`}
              className="mt-2 block truncate text-lg font-semibold leading-6 text-foreground hover:text-primary"
            >
              {fullName}
            </Link>
            <p className="mt-1 truncate text-sm leading-5 text-muted-foreground">
              {pad.recommendedFor.games.map(formatMousepadValue).join(", ")}
            </p>
          </div>
        </div>
      </td>
      <td>
        <div className="space-y-1">
          <p className="text-sm font-semibold leading-5 text-foreground">
            {pad.category === "glass" && pad.glassSurfaceFinish && pad.glassSurfaceFinish !== "unknown"
              ? `${formatMousepadValue(pad.glassSurfaceFinish)} glass`
              : formatMousepadValue(pad.surface)}
          </p>
          <p className="text-sm leading-5 text-muted-foreground">
            {formatMousepadValue(pad.softness)} / {formatMousepadValue(pad.base)}
          </p>
          <p className="text-xs leading-5 text-muted-foreground">
            {formatPadDimensions(pad)}
          </p>
        </div>
      </td>
      <td>
        <MetricCell label={formatFeelLabel(pad.feel.speed, "speed")} value={pad.feel.speed} />
      </td>
      <td>
        <MetricCell label={formatFeelLabel(pad.feel.control, "control")} value={pad.feel.control} tone="alt" />
      </td>
      <td>
        <MetricCell label={formatFeelLabel(pad.feel.stoppingPower, "stoppingPower")} value={pad.feel.stoppingPower} />
      </td>
      <td>
        <MetricCell label={formatFeelLabel(pad.feel.microAdjustments, "microAdjustments")} value={pad.feel.microAdjustments} tone="muted" />
      </td>
      <td>
        <div className="space-y-1">
          <p className="text-sm font-semibold leading-5 text-foreground">
            {formatMousepadValue(pad.availability.india)}
          </p>
          <p className="text-sm leading-5 text-muted-foreground"><RegionalPrice product={`pad/${pad.slug}`} inr={pad.price.inr} usd={pad.price.usd} /></p>
        </div>
      </td>
      <td className="text-right">
        <IconTooltip label={`Open ${fullName} profile`} side="left">
          <Button size="icon-sm" variant="outline" asChild>
            <Link href={`/mousepads/${pad.slug}`} aria-label={`Open ${fullName} profile`}>
              <Eye className="size-4" />
            </Link>
          </Button>
        </IconTooltip>
      </td>
    </tr>
  );
}

function getInitialMousepadFilters(
  searchParams: URLSearchParams,
  initialCategory?: MousepadCategory
): MousepadFilterState {
  const defaults = getDefaultMousepadFilters();

  return {
    ...defaults,
    brand: searchParams.get("brand") ?? defaults.brand,
    category:
      (searchParams.get("category") as MousepadFilterState["category"] | null) ??
      initialCategory ??
      defaults.category,
    surface:
      (searchParams.get("surface") as MousepadFilterState["surface"] | null) ??
      defaults.surface,
    indiaAvailability:
      (searchParams.get("availability") as MousepadFilterState["indiaAvailability"] | null) ??
      defaults.indiaAvailability,
    sort:
      (searchParams.get("sort") as MousepadFilterState["sort"] | null) ??
      defaults.sort,
  };
}

function formatPadDimensions(pad: ListedPad) {
  const size = pad.sizes[0];
  if (!size) return "Size unknown";
  const thickness = size.thickness ? ` · ${size.thickness} mm` : "";
  return `${size.width} × ${size.height} mm${thickness}`;
}

function pinLatestMousepads(
  mousepads: ListedPad[],
  latestOrder: Map<string, number>
) {
  if (latestOrder.size === 0) {
    return mousepads;
  }

  return [...mousepads].sort((left, right) => {
    const leftOrder = latestOrder.get(left.slug);
    const rightOrder = latestOrder.get(right.slug);

    if (leftOrder === undefined && rightOrder === undefined) {
      return 0;
    }

    if (leftOrder === undefined) {
      return 1;
    }

    if (rightOrder === undefined) {
      return -1;
    }

    return leftOrder - rightOrder;
  });
}
