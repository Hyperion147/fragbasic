"use client";

import { useDeferredValue, useMemo } from "react";
import { Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { IconTooltip } from "@/components/ui/tooltip";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  formatMousepadValue,
  getDefaultColorway,
  getMousepadFullName,
} from "@/lib/mousepads";
import type { ListedPad } from "@/lib/mousepads/listed";

type Props = {
  allMousepads: ListedPad[];
  selectedSlugs: string[];
  query: string;
  maxSelected: number;
  onQueryChange: (value: string) => void;
  onAdd: (mousepad: ListedPad) => void;
};

const MAX_VISIBLE_RESULTS = 8;

export function MousepadSelector({
  allMousepads,
  selectedSlugs,
  query,
  maxSelected,
  onQueryChange,
  onAdd,
}: Props) {
  const deferredQuery = useDeferredValue(query);
  const normalizedQuery = deferredQuery.trim().toLowerCase();
  const hasReachedLimit = selectedSlugs.length >= maxSelected;

  const availableMousepads = useMemo(() => {
    const unselected = allMousepads.filter(
      (mousepad) => !selectedSlugs.includes(mousepad.slug)
    );

    if (!normalizedQuery) {
      return unselected.slice(0, MAX_VISIBLE_RESULTS);
    }

    return unselected
      .filter((mousepad) => {
        const searchable = [
          mousepad.brand,
          mousepad.name,
          mousepad.series ?? "",
          mousepad.slug,
          mousepad.category,
        ]
          .join(" ")
          .toLowerCase();

        return searchable.includes(normalizedQuery);
      })
      .slice(0, MAX_VISIBLE_RESULTS);
  }, [allMousepads, normalizedQuery, selectedSlugs]);

  return (
    <Card className="bg-card/90">
      <CardHeader className="pb-3">
        <CardTitle className="panel-title">
          Pick up to three mousepads ({selectedSlugs.length}/{maxSelected})
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-3 pt-0 sm:space-y-4">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Search by brand, series, or mousepad name"
            className="pl-10"
            aria-label="Search mousepads to add to compare"
          />
        </div>

        {hasReachedLimit ? (
          <div className="rounded-2xl bg-background/70 px-4 py-3 text-sm text-muted-foreground shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_6%,transparent)]">
            You already have the maximum of three pads selected. Remove one from
            the comparison strip below to add a different pad.
          </div>
        ) : null}
        
        <div className="grid gap-2 md:gap-3 lg:grid-cols-2">
          {availableMousepads.map((mousepad) => {
            const colorway = getDefaultColorway(mousepad);

            return (
              <div
                key={mousepad.slug}
                className="flex items-center justify-between gap-3 rounded-md soft-surface px-3 py-3 md:px-4 md:py-4"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-3">
                    <span
                      className="size-3 shrink-0 rounded-full border border-border"
                      style={{ backgroundColor: colorway.color }}
                    />
                    <p className="truncate text-sm font-medium text-foreground sm:text-base">
                      {getMousepadFullName(mousepad)}
                    </p>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground sm:mt-2 sm:text-sm">
                    {formatMousepadValue(mousepad.category)} /{" "}
                    {formatMousepadValue(mousepad.surface)}
                  </p>
                </div>

                <IconTooltip label={`Add ${getMousepadFullName(mousepad)} to compare`} side="left">
                  <Button
                    type="button"
                    size="icon-sm"
                    onClick={() => onAdd(mousepad)}
                    disabled={hasReachedLimit}
                    aria-label={`Add ${getMousepadFullName(mousepad)} to compare`}
                  >
                    <Plus className="size-4" />
                  </Button>
                </IconTooltip>
              </div>
            );
          })}
        </div>

        {availableMousepads.length === 0 ? (
          <div className="rounded-md bg-background/70 px-5 py-6 text-center shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_6%,transparent)]">
            <div className="mx-auto max-w-[220px] space-y-2">
              <p className="font-medium text-foreground">No matching mousepads</p>
              <p className="text-sm text-muted-foreground">
                Try a different search term or remove one of the selected pads to see more options.
              </p>
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
