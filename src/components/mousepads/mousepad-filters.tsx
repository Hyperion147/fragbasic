"use client";

import { RotateCcw, Search, SlidersHorizontal } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { IconTooltip } from "@/components/ui/tooltip";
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
  ALL_FILTER_VALUE,
  type FilterOption,
  type IndiaAvailability,
  type MousepadCategory,
  type MousepadFilters,
  type MousepadSortKey,
  type MousepadSurface,
} from "@/lib/mousepads";

type Props = {
  brands?: Array<{ label: string; value: string }>;
  categories: Array<{ label: string; value: MousepadCategory }>;
  surfaces?: Array<FilterOption<MousepadSurface>>;
  availability?: Array<FilterOption<IndiaAvailability>>;
  resultCount: number;
  value: MousepadFilters;
  query: string;
  catalog?: "mousepads" | "glasspads";
  onChange: (next: MousepadFilters) => void;
  onQueryChange: (next: string) => void;
  onReset: () => void;
};

const sortOptions: Array<{ value: MousepadSortKey; label: string }> = [
  { value: "control", label: "Control" },
  { value: "speed", label: "Speed" },
  { value: "stopping-power", label: "Stopping power" },
  { value: "micro-adjustments", label: "Corrections" },
  { value: "humidity-resistance", label: "Humidity resistance" },
];

export function MousepadFilters({
  brands,
  categories,
  surfaces = [],
  availability = [],
  resultCount,
  value,
  query,
  catalog = "mousepads",
  onChange,
  onQueryChange,
  onReset,
}: Props) {
  const isGlasspads = catalog === "glasspads";
  const itemNoun = isGlasspads ? "glasspad" : "mousepad";
  const heading = isGlasspads
    ? "Find glasspads by brand, availability, and ranking"
    : "Find mousepads by feel, surface, and India availability";

  return (
    <Card className="border-border bg-card/90 p-4 shadow-lg shadow-black/5 sm:p-5">
      <div className="grid gap-4 lg:grid-cols-[minmax(220px,0.9fr)_minmax(280px,1fr)_auto] lg:items-end">
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">Filters</p>
          <h2 className="panel-title">{heading}</h2>
        </div>
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">Search</p>
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(event) => onQueryChange(event.target.value)}
              placeholder={
                isGlasspads
                  ? "Search glasspads, brands, finishes"
                  : "Search by brand, series, or model"
              }
              className="pl-10"
              aria-label={
                isGlasspads
                  ? "Search the glasspad database"
                  : "Search the mousepad database"
              }
            />
          </div>
        </div>
        <div className="flex items-center gap-3 lg:justify-end">
          <p className="text-sm text-muted-foreground">
            {resultCount} {itemNoun}
            {resultCount === 1 ? "" : "s"}
          </p>
          <IconTooltip label="Reset all filters" side="left">
            <Button
              variant="outline"
              size="icon-sm"
              onClick={onReset}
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
              {isGlasspads ? "Filter glasspads" : "Filter mousepads"}
            </Button>
          </SheetTrigger>
          <SheetContent side="bottom" className="max-h-[82vh] rounded-t-2xl border-border">
            <SheetHeader className="px-4 pb-2 pt-5">
              <SheetTitle>
                {isGlasspads ? "Filter glasspads" : "Filter mousepads"}
              </SheetTitle>
              <SheetDescription>
                {isGlasspads
                  ? "Tune the list by brand, India availability, or ranking."
                  : "Tune the list by brand, feel, surface, availability, or ranking."}
              </SheetDescription>
            </SheetHeader>
            <div className="overflow-y-auto px-4 pb-6">
              <div className="grid gap-6">
                <MousepadFilterControls
                  brands={brands}
                  categories={categories}
                  surfaces={surfaces}
                  availability={availability}
                  value={value}
                  catalog={catalog}
                  onChange={onChange}
                />
              </div>
            </div>
          </SheetContent>
        </Sheet>
      </div>

      <div
        className={
          isGlasspads
            ? "mt-6 hidden gap-4 lg:grid lg:grid-cols-3"
            : "mt-6 hidden gap-4 lg:grid lg:grid-cols-5"
        }
      >
        <MousepadFilterControls
          brands={brands}
          categories={categories}
          surfaces={surfaces}
          availability={availability}
          value={value}
          catalog={catalog}
          onChange={onChange}
        />
      </div>
    </Card>
  );
}

function MousepadFilterControls({
  brands,
  categories,
  surfaces,
  availability,
  value,
  catalog,
  onChange,
}: {
  brands?: Array<{ label: string; value: string }>;
  categories: Array<{ label: string; value: MousepadCategory }>;
  surfaces: Array<FilterOption<MousepadSurface>>;
  availability: Array<FilterOption<IndiaAvailability>>;
  value: MousepadFilters;
  catalog: "mousepads" | "glasspads";
  onChange: (next: MousepadFilters) => void;
}) {
  const isGlasspads = catalog === "glasspads";

  return (
    <>
      <FilterSelect
        label={isGlasspads ? "Brand" : "Company"}
        value={value.brand}
        onValueChange={(brand) => onChange({ ...value, brand })}
        options={[
          { value: ALL_FILTER_VALUE, label: isGlasspads ? "All brands" : "All companies" },
          ...(brands ?? []),
        ]}
      />

      {!isGlasspads ? (
        <FilterSelect
          label="Feel"
          value={value.category}
          onValueChange={(category) =>
            onChange({
              ...value,
              category: category as MousepadFilters["category"],
            })
          }
          options={[
            { value: ALL_FILTER_VALUE, label: "All feels" },
            ...categories,
          ]}
        />
      ) : null}

      {!isGlasspads ? (
        <FilterSelect
          label="Surface"
          value={value.surface}
          onValueChange={(surface) =>
            onChange({
              ...value,
              surface: surface as MousepadFilters["surface"],
            })
          }
          options={[
            { value: ALL_FILTER_VALUE, label: "All surfaces" },
            ...surfaces,
          ]}
        />
      ) : null}

      <FilterSelect
        label="India availability"
        value={value.indiaAvailability}
        onValueChange={(indiaAvailability) =>
          onChange({
            ...value,
            indiaAvailability:
              indiaAvailability as MousepadFilters["indiaAvailability"],
          })
        }
        options={[
          { value: ALL_FILTER_VALUE, label: "All availability" },
          ...availability,
        ]}
      />

      <FilterSelect
        label="Sort"
        value={value.sort}
        onValueChange={(sort) =>
          onChange({ ...value, sort: sort as MousepadSortKey })
        }
        options={sortOptions}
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
  options: Array<{ value: string; label: string }>;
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
