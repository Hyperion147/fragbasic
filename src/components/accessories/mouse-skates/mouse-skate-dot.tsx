"use client";

import { useId } from "react";

import { IconTooltip } from "@/components/ui/tooltip";
import {
  formatMouseSkateShape,
  getMouseSkateIllustrationVisual,
} from "@/lib/accessories/mouse-skates";
import { cn } from "@/lib/utils";
import type { MouseSkate } from "@/types/accessory";

export function MouseSkateDot({
  skate,
  size = "md",
  className,
  interactive = true,
  preferredColor,
}: {
  skate: MouseSkate;
  size?: "sm" | "md" | "lg";
  className?: string;
  interactive?: boolean;
  preferredColor?: string | null;
}) {
  const gradId = useId();
  const visual = getMouseSkateIllustrationVisual(skate, preferredColor);
  const shape = skate.shape ?? null;
  const shapeLabel = shape ? formatMouseSkateShape(shape) : "Shape unverified";
  const sizeClass = {
    sm: "size-10",
    md: "size-16",
    lg: "size-28",
  }[size];

  const ariaLabel = `${skate.name} skate color ${visual.colorName} (${shapeLabel} illustration)`;
  const strokeOpacity = visual.hasVerifiedColor ? 0.44 : 0.48;
  const fillOpacity = visual.hasVerifiedColor ? 1 : 0.22;

  const graphic = (
    <div
      className={cn(
        "relative flex shrink-0 items-center justify-center",
        sizeClass,
        className,
      )}
      role="img"
      tabIndex={interactive ? 0 : undefined}
      data-shape={shape ?? "unknown"}
      data-illustration="true"
      aria-label={ariaLabel}
    >
      <svg
        viewBox="0 0 96 96"
        className="h-full w-full overflow-visible"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradId} x1="18%" y1="12%" x2="84%" y2="88%">
            <stop offset="0%" stopColor={visual.secondaryHex} />
            <stop offset="100%" stopColor={visual.primaryHex} />
          </linearGradient>
        </defs>

        {shape === "dots" ? (
          <g>
            <circle
              cx="48"
              cy="48"
              r="34"
              fill={`url(#${gradId})`}
              fillOpacity={fillOpacity}
              stroke="currentColor"
              strokeOpacity={strokeOpacity}
              strokeWidth="2"
            />
            <circle
              cx="48"
              cy="48"
              r="24"
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.16"
              strokeWidth="1.5"
            />
            <path
              d="M28 36 A24 24 0 0 1 54 24"
              fill="none"
              stroke="#ffffff"
              strokeOpacity={visual.hasVerifiedColor ? 0.42 : 0.16}
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </g>
        ) : shape === "donuts" ? (
          <g>
            <path
              d="M48 14 A34 34 0 1 0 48 82 A34 34 0 1 0 48 14 Z M48 34 A14 14 0 1 1 48 62 A14 14 0 1 1 48 34 Z"
              fillRule="evenodd"
              fill={`url(#${gradId})`}
              fillOpacity={fillOpacity}
              stroke="currentColor"
              strokeOpacity={strokeOpacity}
              strokeWidth="2"
            />
            <circle
              cx="48"
              cy="48"
              r="24"
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.14"
              strokeWidth="1.25"
            />
          </g>
        ) : shape === "pills" ? (
          <g>
            <rect
              x="10"
              y="28"
              width="76"
              height="40"
              rx="20"
              fill={`url(#${gradId})`}
              fillOpacity={fillOpacity}
              stroke="currentColor"
              strokeOpacity={strokeOpacity}
              strokeWidth="2"
            />
            <rect
              x="18"
              y="35"
              width="60"
              height="26"
              rx="13"
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.15"
              strokeWidth="1.25"
            />
            <line
              x1="28"
              y1="38"
              x2="52"
              y2="38"
              stroke="#ffffff"
              strokeOpacity={visual.hasVerifiedColor ? 0.4 : 0.14}
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </g>
        ) : shape === "mouse-specific" ? (
          <g>
            {/* Contoured front & rear full-size mouse skate diagram */}
            <path
              d="M24 38 C24 22 34 14 48 14 C62 14 72 22 72 38 C72 42 68 44 63 43 C58 42 53 41 48 41 C43 41 38 42 33 43 C28 44 24 42 24 38 Z"
              fill={`url(#${gradId})`}
              fillOpacity={fillOpacity}
              stroke="currentColor"
              strokeOpacity={strokeOpacity}
              strokeWidth="2"
            />
            <path
              d="M26 60 C26 57 30 55 35 56 C40 57 44 58 48 58 C52 58 56 57 61 56 C66 55 70 57 70 60 C70 73 61 82 48 82 C35 82 26 73 26 60 Z"
              fill={`url(#${gradId})`}
              fillOpacity={fillOpacity}
              stroke="currentColor"
              strokeOpacity={strokeOpacity}
              strokeWidth="2"
            />
            <ellipse
              cx="48"
              cy="49.5"
              rx="7.5"
              ry="4.5"
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.28"
              strokeWidth="1.5"
              strokeDasharray="3 2"
            />
          </g>
        ) : (
          <g>
            <circle
              cx="48"
              cy="48"
              r="30"
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.34"
              strokeWidth="2"
              strokeDasharray="5 4"
            />
            <circle
              cx="48"
              cy="48"
              r="14"
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.22"
              strokeWidth="1.5"
            />
          </g>
        )}
      </svg>
    </div>
  );

  if (!interactive) {
    return graphic;
  }

  return (
    <IconTooltip
      label={`${skate.name} (${shapeLabel} illustration${
        visual.hasVerifiedColor ? ` — ${visual.colorName}` : ""
      })`}
    >
      {graphic}
    </IconTooltip>
  );
}
