"use client";

import { RegionalPrice, useCountry } from "@/components/regional-price";
import { getPrice, indiaTier } from "@/lib/pricing/prices";
import { memo, useCallback, useDeferredValue, useMemo, useState } from "react";
import Image from "@/components/optimized-image";
import Link from "@/components/link";
import { usePathname } from "next/navigation";
import { CatalogQuerySync, replaceCatalogUrl } from "@/components/catalog-query-sync";
import {
  Activity,
  CircleDollarSign,
  Ear,
  Eye,
  Radio,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";

import { MetricCell } from "@/components/data-display";
import { IemCard } from "@/components/iems/iem-card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
import {
  formatIemDriverType,
  formatIemSoundSignature,
  getIemFullName,
  getIemScoreTone,
} from "@/lib/iems";
import type { ListedIem } from "@/lib/listed-iem";
import type { IemSoundSignature } from "@/types/iem";
import { IconTooltip, TableHeadLabel } from "@/components/ui/tooltip";

const allFilterValue = "all";
const noIems: readonly ListedIem[] = [];

type SortKey = "score" | "fps" | "value" | "price";
type PriceFilter = typeof allFilterValue | ListedIem["priceTier"];
type BrandFilter = typeof allFilterValue | string;

const priceTierOrder: Record<ListedIem["priceTier"], number> = {
  "under-2000": 1,
  "under-5000": 2,
  midrange: 3,
  premium: 4,
};

export function IemBrowser({
  iems,
  latestAddedSlugs = [],
}: {
  iems: ListedIem[];
  latestAddedSlugs?: readonly string[];
}) {
  const pathname = usePathname();
  const [query, setQuery] = useState("");
  const [brand, setBrand] = useState<BrandFilter>(allFilterValue);
  const [signature, setSignature] = useState<typeof allFilterValue | IemSoundSignature>(
    allFilterValue,
  );
  const [price, setPrice] = useState<PriceFilter>(allFilterValue);
  const [sort, setSort] = useState<SortKey>("score");
  // The input shows each letter at once; the results follow when there is time.
  const resultsQuery = useDeferredValue(query);

  const syncQuery = useCallback((params: URLSearchParams) => {
    setQuery(params.get("q") ?? "");
    setBrand(params.get("brand") ?? allFilterValue);
    setSignature((params.get("signature") as IemSoundSignature | null) ?? allFilterValue);
    const priceParam = params.get("price");
    setPrice(
      priceParam === "budget"
        ? "under-5000"
        : ((priceParam as PriceFilter | null) ?? allFilterValue),
    );
    setSort((params.get("sort") as SortKey | null) ?? "score");
  }, []);

  const signatures = useMemo(
    () => Array.from(new Set(iems.map((iem) => iem.soundSignature))),
    [iems],
  );
  const brands = useMemo(
    () => Array.from(new Set(iems.map((iem) => iem.brand))).sort(),
    [iems],
  );
  const priceTiers = useMemo(
    () =>
      Array.from(new Set(iems.map(indiaTier))).sort(
        (left, right) => priceTierOrder[left] - priceTierOrder[right],
      ),
    [iems],
  );
  const latestAddedSlugSet = useMemo(
    () => new Set<string>(latestAddedSlugs),
    [latestAddedSlugs],
  );

  const country = useCountry();
  const filteredIems = useMemo(() => {
    const normalizedQuery = resultsQuery.trim().toLowerCase();

    return [...iems]
      .filter((iem) => {
        if (brand !== allFilterValue && iem.brand !== brand) {
          return false;
        }

        if (signature !== allFilterValue && iem.soundSignature !== signature) {
          return false;
        }

        if (price !== allFilterValue && indiaTier(iem) !== price) {
          return false;
        }

        if (!normalizedQuery) {
          return true;
        }

        return [
          getIemFullName(iem),
          iem.brand,
          iem.shortName,
          iem.subtitle,
          iem.communitySummary,
          iem.tags.join(" "),
        ]
          .join(" ")
          .toLowerCase()
          .includes(normalizedQuery);
      })
      .sort((left, right) => {
        if (sort === "fps") {
          return right.ratings.fps - left.ratings.fps;
        }

        if (sort === "value") {
          return right.ratings.value - left.ratings.value;
        }

        if (sort === "price") {
          const resolvedCountry = country ?? "";
          const a = getPrice(`iem/${left.slug}`, resolvedCountry);
          const b = getPrice(`iem/${right.slug}`, resolvedCountry);
          const local = Number(b?.market === resolvedCountry) - Number(a?.market === resolvedCountry);
          return local || (a?.currency ?? "ZZZ").localeCompare(b?.currency ?? "ZZZ")
            || (a?.amount ?? left.buying.priceInr ?? Infinity) - (b?.amount ?? right.buying.priceInr ?? Infinity);
        }

        return right.ratings.fragbasic - left.ratings.fragbasic;
      });
  }, [brand, country, iems, price, resultsQuery, signature, sort]);

  const isDefaultBrowse =
    !resultsQuery.trim() &&
    brand === allFilterValue &&
    signature === allFilterValue &&
    price === allFilterValue &&
    sort === "score";
  const latestIems = useMemo(
    () =>
      latestAddedSlugs
        .map((slug) => iems.find((iem) => iem.slug === slug))
        .filter((iem): iem is ListedIem => Boolean(iem)),
    [iems, latestAddedSlugs],
  );
  const showFeatured = isDefaultBrowse && latestIems.length > 0 && latestIems.length < filteredIems.length;
  const tableIems = useMemo(
    () =>
      showFeatured
        ? filteredIems.filter((iem) => !latestAddedSlugSet.has(iem.slug))
        : filteredIems,
    [filteredIems, latestAddedSlugSet, showFeatured],
  );

  const resetFilters = () => {
    setQuery("");
    setBrand(allFilterValue);
    setSignature(allFilterValue);
    setPrice(allFilterValue);
    setSort("score");
    replaceCatalogUrl(pathname);
  };

  // Reads the other filters from the URL, so these handlers stay the same
  // between renders and typing does not redraw the filter controls.
  const updateUrl = useCallback(
    (name: string, value: string, defaultValue: string) => {
      const params = new URLSearchParams(window.location.search);
      if (value === defaultValue) params.delete(name);
      else params.set(name, value);

      const serialized = params.toString();
      replaceCatalogUrl(serialized ? `${pathname}?${serialized}` : pathname);
    },
    [pathname],
  );

  const updateQuery = (next: string) => {
    setQuery(next);
    updateUrl("q", next.trim() ? next : "", "");
  };

  const updateBrand = useCallback((next: string) => {
    setBrand(next);
    updateUrl("brand", next, allFilterValue);
  }, [updateUrl]);

  const updateSignature = useCallback((next: typeof allFilterValue | IemSoundSignature) => {
    setSignature(next);
    updateUrl("signature", next, allFilterValue);
  }, [updateUrl]);

  const updatePrice = useCallback((next: PriceFilter) => {
    setPrice(next);
    updateUrl("price", next, allFilterValue);
  }, [updateUrl]);

  const updateSort = useCallback((next: SortKey) => {
    setSort(next);
    updateUrl("sort", next, "score");
  }, [updateUrl]);

  return (
    <div className="space-y-6">
      <CatalogQuerySync onChange={syncQuery} />
      <Card className="border-border bg-card/90 p-4 shadow-lg shadow-black/5 sm:p-5">
        <div className="grid gap-4 lg:grid-cols-[minmax(220px,0.9fr)_minmax(280px,1fr)_auto] lg:items-end">
          <div className="min-w-0">
            <p className="text-sm text-muted-foreground">Filters</p>
            <h2 className="panel-title">
              Find IEMs by tuning, price, and FPS score
            </h2>
          </div>
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">Search</p>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(event) => updateQuery(event.target.value)}
                placeholder="Search IEMs, tuning, tags"
                className="pl-10"
                aria-label="Search IEMs"
              />
            </div>
          </div>
          <div className="flex items-center gap-3 lg:justify-end">
            <p className="text-sm text-muted-foreground">
              {filteredIems.length} IEM{filteredIems.length === 1 ? "" : "s"}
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
                Filter IEMs
              </Button>
            </SheetTrigger>
            <SheetContent side="bottom" className="max-h-[82vh] rounded-t-2xl border-border">
              <SheetHeader className="px-4 pb-2 pt-5">
                <SheetTitle>Filter IEMs</SheetTitle>
                <SheetDescription>
                  Tune the list by brand, sound signature, price, or ranking.
                </SheetDescription>
              </SheetHeader>
              <div className="overflow-y-auto px-4 pb-6">
                <div className="grid gap-6">
                  <IemFilterControls
                    brand={brand}
                    brands={brands}
                    signature={signature}
                    signatures={signatures}
                    price={price}
                    priceTiers={priceTiers}
                    sort={sort}
                    updateBrand={updateBrand}
                    updateSignature={updateSignature}
                    updatePrice={updatePrice}
                    updateSort={updateSort}
                  />
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>

        <div className="mt-6 hidden gap-4 lg:grid lg:grid-cols-4">
          <IemFilterControls
            brand={brand}
            brands={brands}
            signature={signature}
            signatures={signatures}
            price={price}
            priceTiers={priceTiers}
            sort={sort}
            updateBrand={updateBrand}
            updateSignature={updateSignature}
            updatePrice={updatePrice}
            updateSort={updateSort}
          />
        </div>
      </Card>

      <IemResults
        featuredIems={showFeatured ? latestIems : noIems}
        tableIems={tableIems}
        latestAddedSlugs={latestAddedSlugSet}
      />
    </div>
  );
}

/** Memoized so that typing does not redraw the product list. */
const IemResults = memo(function IemResults({
  featuredIems,
  tableIems,
  latestAddedSlugs,
}: {
  featuredIems: readonly ListedIem[];
  tableIems: readonly ListedIem[];
  latestAddedSlugs: ReadonlySet<string>;
}) {
  return (
    <>
      {featuredIems.length > 0 ? (
        <section aria-labelledby="latest-iems-heading">
          <h2 id="latest-iems-heading" className="sr-only">
            Latest IEM review
          </h2>
          <div className="">
            {featuredIems.map((iem) => (
              <div key={iem.slug}>
                <IemCard iem={iem} featured />
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <div>
      <p className="mb-2 text-xs text-muted-foreground md:hidden">Swipe sideways to see every column.</p>
      <div role="region" aria-label="IEM specifications" tabIndex={0} className="data-scroll-container overflow-x-auto bg-card/35 shadow-[inset_0_1px_0_color-mix(in_srgb,var(--foreground)_5%,transparent)] [scrollbar-width:thin]">
        <table className="data-table min-w-[1180px]">
          <thead>
            <tr>
              <th className="w-[340px]">
                <TableHeadLabel
                  icon={<Ear className="size-3.5" />}
                  label="IEM"
                  tooltip="Model, tuning, and overall FragBasic score"
                />
              </th>
              <th>
                <TableHeadLabel
                  icon={<Radio className="size-3.5" />}
                  label="Build"
                  tooltip="Driver type and cable setup"
                />
              </th>
              <th>
                <TableHeadLabel
                  icon={<Activity className="size-3.5" />}
                  label="FPS"
                  tooltip="Competitive FPS usefulness"
                />
              </th>
              <th>
                <TableHeadLabel
                  icon={<Sparkles className="size-3.5" />}
                  label="Imaging"
                  tooltip="Positional accuracy and directional separation"
                />
              </th>
              <th>
                <TableHeadLabel
                  icon={<Radio className="size-3.5" />}
                  label="Clarity"
                  tooltip="Detail, separation, and clean sound cues"
                />
              </th>
              <th>
                <TableHeadLabel
                  icon={<Sparkles className="size-3.5" />}
                  label="Value"
                  tooltip="Performance for the asking price"
                />
              </th>
              <th>
                <TableHeadLabel
                  icon={<CircleDollarSign className="size-3.5" />}
                  label="Price"
                  tooltip="Store price or labeled reference price"
                />
              </th>
              <th className="text-right">
                <span className="sr-only">Profile</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {tableIems.map((iem) => (
              <IemTableRow
                key={iem.id}
                iem={iem}
                isLatestAdded={latestAddedSlugs.has(iem.slug)}
              />
            ))}
          </tbody>
        </table>
      </div>
      </div>
    </>
  );
});

function IemTableRow({
  iem,
  isLatestAdded,
}: {
  iem: ListedIem;
  isLatestAdded: boolean;
}) {
  const fullName = getIemFullName(iem);

  return (
    <tr>
      <td>
        <div className="flex items-center gap-4">
          <Link
            href={`/iems/${iem.slug}`}
            className="relative block size-18 shrink-0 overflow-hidden bg-background/75 shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_5%,transparent)]"
          >
            <Image
              src={iem.images.main}
              alt={fullName}
              fill
              sizes="72px"
              className="object-cover object-right"
            />
          </Link>
          <div className="min-w-0">
            <div className="flex flex-wrap gap-2">
              <Badge className="text-black">
                {formatIemSoundSignature(iem.soundSignature)}
              </Badge>
              {isLatestAdded ? <Badge variant="outline">Latest</Badge> : null}
            </div>
            <Link
              href={`/iems/${iem.slug}`}
              className="mt-2.5 block truncate text-lg font-semibold leading-6 text-foreground hover:text-primary"
            >
              {fullName}
            </Link>
            <p className="mt-1 truncate text-sm leading-5 text-muted-foreground">
              {getIemScoreTone(iem.ratings.fragbasic)} overall
            </p>
          </div>
        </div>
      </td>
      <td>
        <div className="space-y-1">
          <p className="font-medium text-foreground">
            {formatIemDriverType(iem.driverType)}
          </p>
          <p className="text-xs text-muted-foreground">
            {iem.specs.detachableCable ? "Detachable" : "Fixed"} cable
          </p>
        </div>
      </td>
      <td>
        <MetricCell label="FPS" value={iem.ratings.fps} />
      </td>
      <td>
        <MetricCell label="Imaging" value={iem.ratings.imaging} tone="alt" />
      </td>
      <td>
        <MetricCell label="Clarity" value={iem.ratings.clarity} />
      </td>
      <td>
        <MetricCell label="Value" value={iem.ratings.value} tone="muted" />
      </td>
      <td>
        <div className="space-y-1">
          <p className="font-medium text-foreground"><RegionalPrice product={`iem/${iem.slug}`} inr={iem.buying.priceInr} usd={iem.buying.priceUsd} /></p>
        </div>
      </td>
      <td className="text-right">
        <IconTooltip label={`Open ${fullName} profile`} side="left">
          <Button size="icon-sm" variant="outline" asChild>
            <Link href={`/iems/${iem.slug}`} aria-label={`Open ${fullName} profile`}>
              <Eye className="size-4" />
            </Link>
          </Button>
        </IconTooltip>
      </td>
    </tr>
  );
}

const IemFilterControls = memo(function IemFilterControls({
  brand,
  brands,
  signature,
  signatures,
  price,
  priceTiers,
  sort,
  updateBrand,
  updateSignature,
  updatePrice,
  updateSort,
}: {
  brand: BrandFilter;
  brands: string[];
  signature: typeof allFilterValue | IemSoundSignature;
  signatures: IemSoundSignature[];
  price: PriceFilter;
  priceTiers: ListedIem["priceTier"][];
  sort: SortKey;
  updateBrand: (next: string) => void;
  updateSignature: (next: typeof allFilterValue | IemSoundSignature) => void;
  updatePrice: (next: PriceFilter) => void;
  updateSort: (next: SortKey) => void;
}) {
  return (
    <>
      <FilterSelect
        label="Brand"
        value={brand}
        onValueChange={updateBrand}
        options={[
          { value: allFilterValue, label: "All brands" },
          ...brands.map((option) => ({ value: option, label: option })),
        ]}
      />

      <FilterSelect
        label="Tuning"
        value={signature}
        onValueChange={(next) => updateSignature(next as typeof allFilterValue | IemSoundSignature)}
        options={[
          { value: allFilterValue, label: "All tunings" },
          ...signatures.map((option) => ({
            value: option,
            label: formatIemSoundSignature(option),
          })),
        ]}
      />

      <FilterSelect
        label="India price tier"
        value={price}
        onValueChange={(next) => updatePrice(next as PriceFilter)}
        options={[
          { value: allFilterValue, label: "All prices" },
          ...priceTiers.map((option) => ({
            value: option,
            label: formatPriceTier(option),
          })),
        ]}
      />

      <FilterSelect
        label="Sort"
        value={sort}
        onValueChange={(next) => updateSort(next as SortKey)}
        options={[
          { value: "score", label: "Score" },
          { value: "fps", label: "FPS" },
          { value: "value", label: "Value" },
          { value: "price", label: "Price" },
        ]}
      />
    </>
  );
});

function FilterSelect({
  label,
  value,
  onValueChange,
  options,
}: {
  label: string;
  value: string;
  onValueChange: (next: string) => void;
  options: Array<{ value: string; label: string }>;
}) {
  const selectedLabel = options.find((option) => option.value === value)?.label ?? options[0]?.label;

  return (
    <div className="space-y-2">
      <p className="text-xs font-medium uppercase tracking-[0.16em] text-muted-foreground">{label}</p>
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

function formatPriceTier(priceTier: ListedIem["priceTier"]) {
  const labels: Record<ListedIem["priceTier"], string> = {
    "under-2000": "Under INR 2,000",
    "under-5000": "Under INR 5,000",
    midrange: "Midrange",
    premium: "Premium",
  };

  return labels[priceTier];
}
