"use client";

import { MouseSkateDot } from "@/components/accessories/mouse-skates/mouse-skate-dot";
import OptimizedImage from "@/components/optimized-image";
import {
  formatMouseSkateShape,
  getApprovedMouseSkateImage,
  getMouseSkateIllustrationVisual,
} from "@/lib/accessories/mouse-skates";
import { cn } from "@/lib/utils";
import type { MouseSkate } from "@/types/accessory";

const SIZE_MAP = {
  sm: { box: "size-10", px: 40 },
  md: { box: "size-16", px: 64 },
  lg: { box: "size-40 sm:size-48", px: 192 },
} as const;

export function MouseSkateMedia({
  skate,
  size = "md",
  variant = "inline",
  className,
  showAttribution = false,
  preferredColor,
  dimensionCaption,
}: {
  skate: MouseSkate;
  size?: "sm" | "md" | "lg";
  variant?: "inline" | "stage" | "detail";
  className?: string;
  showAttribution?: boolean;
  preferredColor?: string | null;
  dimensionCaption?: string | null;
}) {
  const approved = getApprovedMouseSkateImage(skate);

  if (variant === "detail") {
    const shapeLabel = skate.shape
      ? formatMouseSkateShape(skate.shape)
      : "Shape unverified";
    const visual = getMouseSkateIllustrationVisual(skate, preferredColor);

    if (approved) {
      return (
        <figure className={cn("space-y-2", className)}>
          <div className="relative flex aspect-[16/10] w-full items-center justify-center overflow-hidden rounded-xl border border-border bg-card/75 sm:aspect-[4/3]">
            <OptimizedImage
              src={approved.src}
              alt={approved.alt}
              fill
              priority
              sizes="(min-width: 1280px) 420px, (min-width: 1024px) 380px, 92vw"
              className="object-contain p-5"
            />
          </div>
          {showAttribution && approved.attribution ? (
            <figcaption className="text-xs text-muted-foreground">
              Photo: {approved.attribution}
            </figcaption>
          ) : null}
        </figure>
      );
    }

    return (
      <figure className={cn("space-y-2", className)}>
        <div
          className="relative flex aspect-[16/10] w-full flex-col items-center justify-center overflow-hidden rounded-xl border border-border bg-muted/30 p-5 text-foreground sm:aspect-[4/3] sm:p-6"
          style={{
            backgroundImage:
              "radial-gradient(color-mix(in srgb, var(--foreground) 11%, transparent) 1px, transparent 1px)",
            backgroundSize: "16px 16px",
          }}
        >
          <MouseSkateDot
            skate={skate}
            size="lg"
            interactive={false}
            preferredColor={preferredColor}
            className="size-32 sm:size-36"
          />

          <div className="pointer-events-none absolute inset-x-3 bottom-3 flex flex-wrap items-center justify-between gap-2">
            <span className="rounded border border-border/80 bg-background/90 px-2 py-1 font-mono text-[11px] leading-none text-muted-foreground backdrop-blur-xs">
              {shapeLabel} · {visual.hasVerifiedColor ? visual.colorName : "Schematic"}
            </span>
            {dimensionCaption ? (
              <span className="rounded border border-border/80 bg-background/90 px-2 py-1 font-mono text-[11px] leading-none text-foreground backdrop-blur-xs">
                {dimensionCaption}
              </span>
            ) : null}
          </div>
        </div>
        {showAttribution ? (
          <figcaption className="text-xs text-muted-foreground">
            Shape-aware schematic diagram (approved product photography pending).
          </figcaption>
        ) : null}
      </figure>
    );
  }

  if (variant === "stage") {
    const shapeLabel = skate.shape
      ? formatMouseSkateShape(skate.shape)
      : "Unverified shape";

    if (approved) {
      return (
        <div
          className={cn(
            "relative flex h-32 w-full items-center justify-center overflow-hidden rounded-lg border border-border/70 bg-background/70 sm:h-36",
            className,
          )}
        >
          <OptimizedImage
            src={approved.src}
            alt={approved.alt}
            fill
            sizes="(min-width: 1280px) 22vw, (min-width: 1024px) 30vw, (min-width: 640px) 45vw, 92vw"
            className="object-contain p-3 transition-transform duration-200 ease-out group-hover/skate-card:scale-[1.03]"
          />
        </div>
      );
    }

    return (
      <div
        className={cn(
          "relative flex h-32 w-full items-center justify-center overflow-hidden rounded-lg border border-border/70 bg-muted/35 text-foreground sm:h-36",
          className,
        )}
        style={{
          backgroundImage:
            "radial-gradient(color-mix(in srgb, var(--foreground) 11%, transparent) 1px, transparent 1px)",
          backgroundSize: "14px 14px",
        }}
      >
        <MouseSkateDot
          skate={skate}
          size="md"
          interactive={false}
          preferredColor={preferredColor}
          className="size-20 transition-transform duration-200 ease-out group-hover/skate-card:scale-[1.04]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-2 left-2.5 rounded border border-border/80 bg-background/85 px-1.5 py-0.5 font-mono text-[10px] leading-none text-muted-foreground backdrop-blur-xs"
        >
          {shapeLabel} · Diagram
        </span>
      </div>
    );
  }

  if (!approved) {
    return (
      <div className={cn("inline-flex flex-col items-center gap-2", className)}>
        <MouseSkateDot skate={skate} size={size} preferredColor={preferredColor} />
        {showAttribution ? (
          <span className="font-mono text-[11px] text-muted-foreground">
            Shape diagram (no approved photo yet)
          </span>
        ) : null}
      </div>
    );
  }

  const dimensions = SIZE_MAP[size];

  return (
    <figure className={cn("inline-flex flex-col items-center gap-2", className)}>
      <div
        className={cn(
          "relative shrink-0 overflow-hidden rounded-2xl border border-border/70 bg-card/80",
          dimensions.box,
        )}
      >
        <OptimizedImage
          src={approved.src}
          alt={approved.alt}
          width={dimensions.px}
          height={dimensions.px}
          sizes={`${dimensions.px}px`}
          className="h-full w-full object-contain p-1.5"
        />
      </div>
      {showAttribution && approved.attribution ? (
        <figcaption className="text-center text-xs text-muted-foreground">
          Photo: {approved.attribution}
        </figcaption>
      ) : null}
    </figure>
  );
}
