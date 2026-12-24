"use client";

import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useCompareSelection } from "@/hooks/use-compare-selection";
import {
  IEM_COMPARE_EVENT,
  IEM_COMPARE_LIMIT,
  IEM_COMPARE_STORAGE_KEY,
  MOUSEPAD_COMPARE_EVENT,
  MOUSEPAD_COMPARE_LIMIT,
  MOUSEPAD_COMPARE_STORAGE_KEY,
} from "@/lib/compare-selection";

export function AddPadToCompareButton({
  slug,
  label = "Add to compare",
}: {
  slug: string;
  label?: string;
}) {
  const { selectedSlugs, addSlug } = useCompareSelection({
    storageKey: MOUSEPAD_COMPARE_STORAGE_KEY,
    eventName: MOUSEPAD_COMPARE_EVENT,
    limit: MOUSEPAD_COMPARE_LIMIT,
  });
  const alreadyAdded = selectedSlugs.includes(slug);
  const full = selectedSlugs.length >= MOUSEPAD_COMPARE_LIMIT && !alreadyAdded;

  return (
    <Button
      type="button"
      variant="outline"
      disabled={full}
      onClick={() => addSlug(slug)}
    >
      <Plus className="size-4" />
      {alreadyAdded ? "Added to compare" : full ? "Compare set full" : label}
    </Button>
  );
}

export function AddIemToCompareButton({ slug }: { slug: string }) {
  const { selectedSlugs, addSlug } = useCompareSelection({
    storageKey: IEM_COMPARE_STORAGE_KEY,
    eventName: IEM_COMPARE_EVENT,
    limit: IEM_COMPARE_LIMIT,
  });
  const alreadyAdded = selectedSlugs.includes(slug);
  const full = selectedSlugs.length >= IEM_COMPARE_LIMIT && !alreadyAdded;

  return (
    <Button
      type="button"
      variant="outline"
      disabled={full}
      onClick={() => addSlug(slug)}
    >
      <Plus className="size-4" />
      {alreadyAdded ? "Added to compare" : full ? "Compare set full" : "Add to compare"}
    </Button>
  );
}
