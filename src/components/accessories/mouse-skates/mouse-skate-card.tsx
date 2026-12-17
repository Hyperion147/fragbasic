"use client";

import Link from "next/link";
import { ArrowRight, Check, Plus } from "lucide-react";

import { MouseSkateMedia } from "@/components/accessories/mouse-skates/mouse-skate-media";
import { Button } from "@/components/ui/button";
import {
  formatMouseSkateMaterial,
  formatMouseSkateShape,
  getMouseSkateCompatibilityType,
  getMouseSkateDimensionsSummary,
  getMouseSkateFullName,
  getMouseSkateSupportedSurfaces,
  getMouseSkateSurfaceFitClass,
} from "@/lib/accessories/mouse-skates";
import { cn } from "@/lib/utils";
import type { MouseSkate } from "@/types/accessory";

type MouseSkateCardProps = {
  skate: MouseSkate;
  selectedForCompare: boolean;
  compareDisabled: boolean;
  onToggleCompare: (slug: string) => void;
};

export function MouseSkateCard({
  skate,
  selectedForCompare,
  compareDisabled,
  onToggleCompare,
}: MouseSkateCardProps) {
  const fullName = getMouseSkateFullName(skate);
  const material = formatMouseSkateMaterial(skate.material);
  const shape = formatMouseSkateShape(skate.shape);
  const compatibility = getMouseSkateCompatibilityType(skate);
  const dimensions = getMouseSkateDimensionsSummary(skate);
  const supportedSurfaces = getMouseSkateSupportedSurfaces(skate);
  const detailHref = `/accessories/mouse-skates/${skate.slug}`;

  const sizeValue =
    dimensions.footprint ??
    (compatibility === "mouse-specific" ? "Per-mouse cut" : null);

  return (
    <article
      className={cn(
        "group/skate-card flex h-full flex-col rounded-xl border bg-card/75 p-3.5 transition-colors duration-150",
        selectedForCompare
          ? "border-brand/70 bg-card shadow-[0_0_0_1px_color-mix(in_srgb,var(--brand)_45%,transparent)]"
          : "border-border hover:border-foreground/20 hover:bg-card/95",
      )}
    >
      <Link
        href={detailHref}
        className="block rounded-lg focus-visible:outline-none"
      >
        <MouseSkateMedia skate={skate} variant="stage" />
      </Link>

      <div className="mt-2.5 min-w-0">
        <p className="truncate text-xs font-medium text-muted-foreground">
          {skate.brand}
        </p>
        <h2 className="mt-0.5 line-clamp-2 min-h-[2.25rem] font-heading text-[15px] font-semibold leading-snug text-foreground">
          <Link
            href={detailHref}
            className="transition-colors hover:text-brand-hover focus-visible:text-brand-hover"
          >
            {skate.name}
          </Link>
        </h2>
      </div>

      <dl className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-2 border-t border-border/70 pt-2.5 text-xs">
        <SpecCell
          label="Material"
          value={material}
          muted={!skate.material}
        />
        <SpecCell
          label="Shape"
          value={shape}
          muted={!skate.shape}
        />
        <SpecCell
          label="Size"
          value={sizeValue ?? "—"}
          mono={Boolean(dimensions.footprint)}
          muted={!sizeValue}
        />
        <SpecCell
          label="Thickness"
          value={dimensions.thickness ?? "—"}
          mono={Boolean(dimensions.thickness)}
          muted={!dimensions.thickness}
        />
      </dl>

      <div className="mb-3 mt-2.5 flex min-h-[26px] flex-wrap items-center gap-1.5">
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
          <span className="text-[11px] text-muted-foreground">
            Surface fit unverified
          </span>
        )}
        {dimensions.quantity ? (
          <span className="ml-auto font-mono text-[11px] text-muted-foreground">
            {dimensions.quantity}
          </span>
        ) : null}
      </div>

      <div className="mt-auto flex items-center justify-between gap-2 border-t border-border/70 pt-3">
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
          className={cn(
            "h-9 px-2.5 text-xs font-medium transition-transform duration-150 active:scale-[0.97]",
            selectedForCompare &&
              "border-brand/50 bg-[color:color-mix(in_srgb,var(--brand)_16%,transparent)] text-foreground hover:bg-[color:color-mix(in_srgb,var(--brand)_22%,transparent)]",
          )}
        >
          {selectedForCompare ? (
            <>
              <Check className="size-3.5 text-brand-hover" aria-hidden="true" />
              Selected
            </>
          ) : (
            <>
              <Plus className="size-3.5" aria-hidden="true" />
              Compare
            </>
          )}
        </Button>

        <Link
          href={detailHref}
          className="inline-flex h-9 items-center gap-1 rounded-md px-2 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          Details
          <ArrowRight className="size-3.5 transition-transform duration-150 group-hover/skate-card:translate-x-0.5" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}

function SpecCell({
  label,
  value,
  mono = false,
  muted = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
  muted?: boolean;
}) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] leading-4 text-muted-foreground">{label}</dt>
      <dd
        className={cn(
          "mt-0.5 truncate font-medium leading-4",
          mono && "font-mono text-[11.5px]",
          muted ? "text-muted-foreground" : "text-foreground",
        )}
        title={value}
      >
        {value}
      </dd>
    </div>
  );
}
