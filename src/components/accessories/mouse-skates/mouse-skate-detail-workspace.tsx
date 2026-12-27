"use client";

import { useMemo, useState } from "react";
import Link from "@/components/link";
import {
  ArrowLeft,
  ArrowLeftRight,
  Check,
  Info,
  Plus,
} from "lucide-react";

import { MouseSkateMedia } from "@/components/accessories/mouse-skates/mouse-skate-media";
import { useMouseSkateCompareSelection } from "@/components/accessories/mouse-skates/use-mouse-skate-compare-selection";
import { ClientShareButton } from "@/components/ClientShareButton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  CATALOG_SURFACES,
  MOUSE_SKATE_COMPARE_LIMIT,
  buildMouseSkateCatalogHref,
  buildMouseSkateCompareHref,
  formatMouseSkateCompatibility,
  formatMouseSkateEdgeProfile,
  formatMouseSkateMaterial,
  formatMouseSkateShape,
  formatMouseSkateVariantDimensions,
  formatMouseSkateVariantLabel,
  formatMouseSkateVariantThickness,
  formatMouseSkateColorName,
  getMouseSkateCompatibilityType,
  getMouseSkateEffectiveSurfaceFit,
  getMouseSkateEvidenceSummary,
  getMouseSkateFullName,
  getMouseSkateSurfaceFitClass,
  resolveMouseSkateVariantSpecs,
} from "@/lib/accessories/mouse-skates";
import { cn } from "@/lib/utils";
import type { MouseSkate, MouseSkateSurfaceFit } from "@/types/accessory";

const ALL_SURFACE_KEYS = [
  ...CATALOG_SURFACES,
  { key: "coated" as const, label: "Coated" },
];

type SurfaceChip = {
  key: string;
  label: string;
  fit: MouseSkateSurfaceFit;
};

export function MouseSkateDetailWorkspace({ skate }: { skate: MouseSkate }) {
  const variants = useMemo(() => skate.variants ?? [], [skate.variants]);
  const [selectedVariantIndex, setSelectedVariantIndex] = useState(0);

  const activeVariant = useMemo(
    () => resolveMouseSkateVariantSpecs(skate, selectedVariantIndex),
    [skate, selectedVariantIndex],
  );

  const { selectedSlugs, toggleSlug } = useMouseSkateCompareSelection();
  const isInCompare = selectedSlugs.includes(skate.slug);
  const compareLimitReached =
    selectedSlugs.length >= MOUSE_SKATE_COMPARE_LIMIT && !isInCompare;

  const compareTargetSlugs = useMemo(() => {
    if (isInCompare) {
      return selectedSlugs;
    }
    if (selectedSlugs.length >= MOUSE_SKATE_COMPARE_LIMIT) {
      return [...selectedSlugs.slice(0, MOUSE_SKATE_COMPARE_LIMIT - 1), skate.slug];
    }
    return [...selectedSlugs, skate.slug];
  }, [isInCompare, selectedSlugs, skate.slug]);

  const compareHref = buildMouseSkateCompareHref(compareTargetSlugs);
  const catalogHref = buildMouseSkateCatalogHref(selectedSlugs);

  const fullName = getMouseSkateFullName(skate);
  const materialLabel = formatMouseSkateMaterial(skate.material);
  const shapeLabel = formatMouseSkateShape(skate.shape);
  const compatibilityType = getMouseSkateCompatibilityType(skate);
  const compatibilityLabel = formatMouseSkateCompatibility(compatibilityType);
  const edgeLabel = formatMouseSkateEdgeProfile(skate.construction?.edgeProfile);
  const evidence = useMemo(() => getMouseSkateEvidenceSummary(skate), [skate]);

  const surfaceChips = useMemo<SurfaceChip[]>(() => {
    const items: SurfaceChip[] = [];
    for (const surface of ALL_SURFACE_KEYS) {
      let fit: MouseSkateSurfaceFit | null = null;
      if (surface.key === "coated") {
        const direct = skate.surfaceFit?.coated;
        if (direct && direct !== "unknown") {
          fit = direct;
        } else if (skate.specs?.discouragedSurfaces?.includes("coated")) {
          fit = "avoid";
        } else if (skate.specs?.recommendedSurfaces?.includes("coated")) {
          fit = "good";
        }
      } else {
        fit = getMouseSkateEffectiveSurfaceFit(skate, surface.key);
      }

      if (fit) {
        items.push({ key: surface.key, label: surface.label, fit });
      }
    }
    return items;
  }, [skate]);

  const dimensionCaption =
    [activeVariant.dimensions, activeVariant.thickness]
      .filter((part): part is string => Boolean(part))
      .join(" · ") || null;

  const constructionParts: string[] = [];
  if (edgeLabel) constructionParts.push(edgeLabel);
  if (skate.construction?.dampingLayer) {
    constructionParts.push(skate.construction.dampingLayer);
  } else if (skate.construction?.coreReinforcement) {
    constructionParts.push(skate.construction.coreReinforcement);
  }
  const constructionHighlight =
    constructionParts.length > 0 ? constructionParts.join(" · ") : null;

  const variantTableColumns = useMemo(() => {
    const hasQuantity = variants.some(
      (v) => typeof v.quantity === "number" || Boolean(v.quantityNote),
    );
    const hasColor = variants.some((v) => Boolean(v.color));
    const hasMice = variants.some((v) => (v.compatibleMice?.length ?? 0) > 0);
    const hasNotes = variants.some((v) => Boolean(v.notes || v.sku));
    return { hasQuantity, hasColor, hasMice, hasNotes };
  }, [variants]);

  const showSeriesChip =
    Boolean(skate.series) &&
    skate.series!.toLowerCase() !== skate.name.toLowerCase() &&
    skate.series!.toLowerCase() !== fullName.toLowerCase();

  const distinctVariantColors = new Set(
    variants
      .map((variant) => variant.color?.trim().toLowerCase())
      .filter((color): color is string => Boolean(color)),
  );
  const showVariantColorPrefix = distinctVariantColors.size > 1;

  const shapeFitValue = !skate.shape
    ? "Unknown"
    : skate.shape === "mouse-specific"
      ? "Full-size · Mouse-specific"
      : `${shapeLabel} · ${compatibilityLabel}`;

  return (
    <div className="space-y-6">
      <div className="grid gap-5 lg:grid-cols-[360px_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:gap-x-8 lg:gap-y-4 xl:grid-cols-[400px_minmax(0,1fr)]">
        {/* Identity header: first on mobile, top of right column on desktop (single DOM node, single h1) */}
        <div className="space-y-2 lg:col-start-2 lg:row-start-1">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Link
              href={`/accessories/mouse-skates?brand=${encodeURIComponent(skate.brand)}`}
              className="font-semibold text-foreground transition-colors hover:text-brand-hover"
            >
              {skate.brand}
            </Link>
            {showSeriesChip ? (
              <>
                <span className="text-border" aria-hidden="true">/</span>
                <span className="text-muted-foreground">{skate.series}</span>
              </>
            ) : null}
            <Badge
              variant="outline"
              className={cn(
                "ml-auto text-[11px]",
                evidence.needsIndependentReview
                  ? "border-[var(--fit-usable-border)] bg-[var(--fit-usable-bg)] text-[var(--fit-usable-fg)]"
                  : "border-border bg-muted/40 text-muted-foreground",
              )}
            >
              {evidence.badgeLabel}
            </Badge>
          </div>
          <h1 className="font-heading text-2xl font-semibold leading-tight text-foreground sm:text-3xl">
            {fullName}
          </h1>
        </div>

        {/* Visual column: second on mobile, spans left column on desktop */}
        <div className="space-y-3 lg:col-start-1 lg:row-span-2 lg:row-start-1">
          <MouseSkateMedia
            skate={skate}
            variant="detail"
            showAttribution
            preferredColor={activeVariant.rawColor}
            dimensionCaption={dimensionCaption}
          />

          {/* Compact surface compatibility card under visual */}
          <div className="rounded-xl border border-border bg-card/65 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-semibold uppercase text-muted-foreground">
                Surface compatibility
              </h2>
              <span className="font-mono text-[11px] text-muted-foreground">
                {surfaceChips.length > 0
                  ? `${surfaceChips.length} verified`
                  : "Unverified"}
              </span>
            </div>

            {surfaceChips.length > 0 ? (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {surfaceChips.map((item) => (
                  <span
                    key={item.key}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs font-medium leading-none",
                      getMouseSkateSurfaceFitClass(item.fit),
                    )}
                  >
                    <span>{item.label}</span>
                    <span className="opacity-70">·</span>
                    <span className="capitalize">{item.fit}</span>
                  </span>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-xs text-muted-foreground">
                Surface compatibility has not been verified from published sources yet.
              </p>
            )}
          </div>
        </div>

        {/* Primary specification & action column */}
        <div className="min-w-0 space-y-5 lg:col-start-2 lg:row-start-2">
          {/* Original research-backed summary */}
          <div>
            {skate.description ? (
              <p className="max-w-3xl text-sm leading-6 text-muted-foreground sm:text-[15px]">
                {skate.description}
              </p>
            ) : (
              <p className="max-w-3xl text-sm leading-6 text-muted-foreground">
                Specs below focus on verified compatibility. A longer research summary will appear once manufacturer or independent sources are confirmed.
              </p>
            )}
          </div>

          {/* Variant selector (only shown when multiple verified variants exist) */}
          {variants.length > 1 ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p
                  id="variant-selector-label"
                  className="text-xs font-semibold uppercase text-muted-foreground"
                >
                  Verified variants ({variants.length})
                </p>
                <span className="text-xs text-muted-foreground">
                  Specs below reflect selected variant only
                </span>
              </div>
              <div
                role="radiogroup"
                aria-labelledby="variant-selector-label"
                className="flex flex-wrap gap-2"
              >
                {variants.map((variant, index) => {
                  const isSelected = index === selectedVariantIndex;
                  const label = formatMouseSkateVariantLabel(variant, index);
                  const swatchColor = formatMouseSkateColorName(variant.color);

                  return (
                    <button
                      key={`${label}-${index}`}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => setSelectedVariantIndex(index)}
                      className={cn(
                        "inline-flex min-h-9 items-center gap-2 rounded-lg border px-3 py-1.5 text-left text-xs font-medium transition-colors duration-150 active:scale-[0.97]",
                        isSelected
                          ? "border-brand bg-[color:color-mix(in_srgb,var(--brand)_14%,var(--card))] text-foreground shadow-[0_0_0_1px_color-mix(in_srgb,var(--brand)_35%,transparent)]"
                          : "border-border bg-card/65 text-muted-foreground hover:border-foreground/25 hover:text-foreground",
                      )}
                    >
                      {showVariantColorPrefix &&
                      swatchColor &&
                      !label.toLowerCase().includes(swatchColor.toLowerCase()) ? (
                        <span className="text-[11px] opacity-75">
                          {swatchColor} ·
                        </span>
                      ) : null}
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          {/* Key verified specifications grid */}
          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-3">
            <SpecTile
              label="Contact material"
              value={materialLabel}
              subtext={skate.materialDetail ?? undefined}
              muted={!skate.material}
            />
            <SpecTile
              label="Shape & fit"
              value={shapeFitValue}
              muted={!skate.shape}
            />
            <SpecTile
              label="Dimensions"
              value={activeVariant.dimensions ?? "See compatibility"}
              mono={Boolean(activeVariant.dimensions && activeVariant.dimensions !== "Per-mouse cut")}
              muted={!activeVariant.dimensions}
            />
            <SpecTile
              label="Thickness"
              value={activeVariant.thickness ?? "See compatibility"}
              mono={Boolean(activeVariant.thickness)}
              muted={!activeVariant.thickness}
            />
            <SpecTile
              label="Pack quantity"
              value={activeVariant.quantity ?? "See compatibility"}
              subtext={activeVariant.quantityNote ?? undefined}
              mono={Boolean(activeVariant.quantity)}
              muted={!activeVariant.quantity}
            />
            <SpecTile
              label={activeVariant.color ? "Colorway" : "Construction"}
              value={
                activeVariant.color ??
                constructionHighlight ??
                "See compatibility"
              }
              subtext={
                activeVariant.color && constructionHighlight
                  ? constructionHighlight
                  : undefined
              }
              muted={!activeVariant.color && !constructionHighlight}
            />
          </dl>

          {/* Variant-specific compatibility / SKU / notes (never mixed across variants) */}
          {activeVariant.compatibleMice.length > 0 ||
          activeVariant.sku ||
          activeVariant.notes ? (
            <div className="flex flex-wrap items-start gap-x-5 gap-y-2 rounded-lg border border-border/80 bg-card/55 px-3.5 py-2.5 text-xs">
              {activeVariant.sku ? (
                <div>
                  <span className="text-muted-foreground">SKU: </span>
                  <span className="font-mono font-medium text-foreground">
                    {activeVariant.sku}
                  </span>
                </div>
              ) : null}
              {activeVariant.compatibleMice.length > 0 ? (
                <div>
                  <span className="text-muted-foreground">Verified mouse fit: </span>
                  <span className="font-medium text-foreground">
                    {activeVariant.compatibleMice.join(", ")}
                  </span>
                </div>
              ) : null}
              {activeVariant.notes ? (
                <div className="flex items-start gap-1.5 text-muted-foreground">
                  <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                  <span>{activeVariant.notes}</span>
                </div>
              ) : null}
            </div>
          ) : null}

          {/* Primary actions */}
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <Button
              asChild
              className="h-10 transition-transform duration-150 active:scale-[0.97]"
            >
              <Link href={compareHref}>
                <ArrowLeftRight className="size-4" aria-hidden="true" />
                {compareTargetSlugs.length > 1
                  ? `Compare (${compareTargetSlugs.length} skates)`
                  : "Compare this skate"}
              </Link>
            </Button>

            <Button
              type="button"
              variant={isInCompare ? "secondary" : "outline"}
              aria-pressed={isInCompare}
              disabled={compareLimitReached}
              onClick={() => toggleSlug(skate.slug)}
              className={cn(
                "h-10 transition-transform duration-150 active:scale-[0.97]",
                isInCompare &&
                  "border-brand/50 bg-[color:color-mix(in_srgb,var(--brand)_16%,transparent)] text-foreground hover:bg-[color:color-mix(in_srgb,var(--brand)_22%,transparent)]",
              )}
            >
              {isInCompare ? (
                <>
                  <Check className="size-4 text-brand-hover" aria-hidden="true" />
                  In compare ({selectedSlugs.length}/{MOUSE_SKATE_COMPARE_LIMIT})
                </>
              ) : compareLimitReached ? (
                <>Compare list full ({MOUSE_SKATE_COMPARE_LIMIT}/{MOUSE_SKATE_COMPARE_LIMIT})</>
              ) : (
                <>
                  <Plus className="size-4" aria-hidden="true" />
                  Add to compare
                </>
              )}
            </Button>

            <ClientShareButton
              href={`/accessories/mouse-skates/${skate.slug}`}
              label="Share"
            />

            <Button
              variant="ghost"
              size="sm"
              asChild
              className="h-10 text-muted-foreground hover:text-foreground"
            >
              <Link href={catalogHref}>
                <ArrowLeft className="size-3.5" aria-hidden="true" />
                Catalog
              </Link>
            </Button>
          </div>
        </div>
      </div>

      {/* Multi-variant comparison table (synced with variant selector above) */}
      {variants.length > 1 ? (
        <section
          aria-label="All verified variants"
          className="rounded-xl border border-border bg-card/60"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
            <h2 className="font-heading text-sm font-semibold text-foreground">
              All verified variants
            </h2>
            <p className="text-xs text-muted-foreground">
              Select a row to inspect that variant above
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] border-collapse text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-border/80 text-[11px] uppercase text-muted-foreground">
                  <th scope="col" className="px-4 py-2.5 font-medium">
                    Variant
                  </th>
                  <th scope="col" className="px-4 py-2.5 font-medium">
                    Dimensions
                  </th>
                  <th scope="col" className="px-4 py-2.5 font-medium">
                    Thickness
                  </th>
                  {variantTableColumns.hasQuantity ? (
                    <th scope="col" className="px-4 py-2.5 font-medium">
                      Pack qty
                    </th>
                  ) : null}
                  {variantTableColumns.hasColor ? (
                    <th scope="col" className="px-4 py-2.5 font-medium">
                      Colorway
                    </th>
                  ) : null}
                  {variantTableColumns.hasMice ? (
                    <th scope="col" className="px-4 py-2.5 font-medium">
                      Compatible mice
                    </th>
                  ) : null}
                  {variantTableColumns.hasNotes ? (
                    <th scope="col" className="px-4 py-2.5 font-medium">
                      Notes
                    </th>
                  ) : null}
                </tr>
              </thead>
              <tbody>
                {variants.map((variant, index) => {
                  const isSelected = index === selectedVariantIndex;
                  const label = formatMouseSkateVariantLabel(variant, index);
                  const dims = formatMouseSkateVariantDimensions(variant);
                  const thick = formatMouseSkateVariantThickness(variant);
                  const color = formatMouseSkateColorName(variant.color);

                  return (
                    <tr
                      key={`${label}-${index}`}
                      className={cn(
                        "border-b border-border/60 transition-colors last:border-0",
                        isSelected
                          ? "bg-[color:color-mix(in_srgb,var(--brand)_10%,transparent)]"
                          : "hover:bg-muted/35",
                      )}
                    >
                      <th scope="row" className="px-4 py-2.5 font-medium text-foreground">
                        <button
                          type="button"
                          onClick={() => setSelectedVariantIndex(index)}
                          className="inline-flex items-center gap-2 text-left hover:text-brand-hover"
                        >
                          <span
                            className={cn(
                              "size-2 shrink-0 rounded-full",
                              isSelected ? "bg-brand" : "bg-border",
                            )}
                            aria-hidden="true"
                          />
                          <span>{label}</span>
                        </button>
                      </th>
                      <td className="px-4 py-2.5 font-mono text-xs text-foreground">
                        {dims ?? (
                          <span className="font-sans text-muted-foreground">—</span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-xs text-foreground">
                        {thick ?? (
                          <span className="font-sans text-muted-foreground">—</span>
                        )}
                      </td>
                      {variantTableColumns.hasQuantity ? (
                        <td className="px-4 py-2.5 text-xs text-foreground">
                          {typeof variant.quantity === "number" ? (
                            <span className="font-mono">{variant.quantity} pcs</span>
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                          {variant.quantityNote ? (
                            <span className="mt-0.5 block text-[11px] text-muted-foreground">
                              {variant.quantityNote}
                            </span>
                          ) : null}
                        </td>
                      ) : null}
                      {variantTableColumns.hasColor ? (
                        <td className="px-4 py-2.5 text-xs text-foreground">
                          {color ?? (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </td>
                      ) : null}
                      {variantTableColumns.hasMice ? (
                        <td className="px-4 py-2.5 text-xs text-muted-foreground">
                          {variant.compatibleMice?.length
                            ? variant.compatibleMice.join(", ")
                            : "—"}
                        </td>
                      ) : null}
                      {variantTableColumns.hasNotes ? (
                        <td className="px-4 py-2.5 text-xs text-muted-foreground">
                          {[variant.sku ? `SKU ${variant.sku}` : null, variant.notes]
                            .filter(Boolean)
                            .join(" · ") || "—"}
                        </td>
                      ) : null}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
    </div>
  );
}

function SpecTile({
  label,
  value,
  subtext,
  mono = false,
  muted = false,
}: {
  label: string;
  value: string;
  subtext?: string;
  mono?: boolean;
  muted?: boolean;
}) {
  return (
    <div className="min-w-0 bg-card/85 px-3.5 py-3">
      <dt className="text-[11px] font-medium text-muted-foreground">{label}</dt>
      <dd
        className={cn(
          "mt-1 text-sm font-medium leading-snug",
          mono && "font-mono text-[13px]",
          muted ? "text-muted-foreground" : "text-foreground",
        )}
      >
        {value}
      </dd>
      {subtext ? (
        <p className="mt-1 line-clamp-2 text-[11px] leading-4 text-muted-foreground">
          {subtext}
        </p>
      ) : null}
    </div>
  );
}
