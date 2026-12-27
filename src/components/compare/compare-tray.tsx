"use client";

import Link from "@/components/link";
import { usePathname } from "next/navigation";
import { Scale, X } from "lucide-react";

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

export function CompareTray() {
  const pathname = usePathname();
  const pads = useCompareSelection({
    storageKey: MOUSEPAD_COMPARE_STORAGE_KEY,
    eventName: MOUSEPAD_COMPARE_EVENT,
    limit: MOUSEPAD_COMPARE_LIMIT,
  });
  const iems = useCompareSelection({
    storageKey: IEM_COMPARE_STORAGE_KEY,
    eventName: IEM_COMPARE_EVENT,
    limit: IEM_COMPARE_LIMIT,
  });

  const onCompareTool =
    pathname === "/mousepads/compare" ||
    pathname.startsWith("/mousepads/compare/universal") ||
    pathname.startsWith("/iems/compare") ||
    pathname.startsWith("/accessories/mouse-skates/compare");
  const showPads =
    pads.selectedSlugs.length > 0 && !pathname.startsWith("/iems") && !onCompareTool;
  const showIems =
    iems.selectedSlugs.length > 0 && pathname.startsWith("/iems") && !onCompareTool;
  if (!showPads && !showIems) return null;

  if (showIems) {
    const href =
      iems.selectedSlugs.length === 2
        ? `/iems/compare?left=${iems.selectedSlugs[0]}&right=${iems.selectedSlugs[1]}`
        : `/iems/compare?left=${iems.selectedSlugs[0]}`;
    return (
      <TrayShell
        label={`${iems.selectedSlugs.length}/${IEM_COMPARE_LIMIT} IEMs selected`}
        href={href}
        canCompare={iems.selectedSlugs.length === 2}
        onClear={iems.clearSlugs}
        slugs={iems.selectedSlugs}
        onRemove={iems.removeSlug}
      />
    );
  }

  return (
    <TrayShell
      label={`${pads.selectedSlugs.length}/${MOUSEPAD_COMPARE_LIMIT} pads selected`}
      href={`/mousepads/compare/universal?pads=${pads.selectedSlugs.join(",")}`}
      canCompare={pads.selectedSlugs.length >= 2}
      onClear={pads.clearSlugs}
      slugs={pads.selectedSlugs}
      onRemove={pads.removeSlug}
    />
  );
}

function TrayShell({
  label,
  href,
  canCompare,
  onClear,
  slugs,
  onRemove,
}: {
  label: string;
  href: string;
  canCompare: boolean;
  onClear: () => void;
  slugs: string[];
  onRemove: (slug: string) => void;
}) {
  return (
    <div className="sticky bottom-0 z-40 border-t border-border bg-background/95 px-4 py-3 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-foreground">{label}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {slugs.map((slug) => (
              <button
                key={slug}
                type="button"
                onClick={() => onRemove(slug)}
                className="inline-flex items-center gap-1 rounded-full border border-border px-2 py-1 text-xs text-muted-foreground hover:text-foreground"
              >
                {slug}
                <X className="size-3" />
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="ghost" size="sm" onClick={onClear}>
            Clear
          </Button>
          {canCompare ? (
            <Button size="sm" asChild>
              <Link href={href}>
                <Scale className="size-4" />
                Compare now
              </Link>
            </Button>
          ) : (
            <Button size="sm" disabled>
              <Scale className="size-4" />
              Add one more
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
