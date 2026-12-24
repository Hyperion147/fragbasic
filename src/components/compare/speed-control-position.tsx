import { Card } from "@/components/ui/card"
import {
  SPEED_CONTROL_ZONES,
  formatFeelLabel,
  getCalibratedFeelValue,
  type FeelScaleMode,
  getMousepadFullName,
  getMousepadSpeedControlPosition,
  getSpeedControlZoneLabel,
} from "@/lib/mousepads"
import type { Mousepad } from "@/types/mousepad"

type Props = {
  left: Mousepad
  right: Mousepad
  mode: FeelScaleMode
}

export function SpeedControlPosition({ left, right, mode }: Props) {
  const leftPosition = getMousepadSpeedControlPosition(left, mode)
  const rightPosition = getMousepadSpeedControlPosition(right, mode)

  return (
    <Card className="border-border bg-card p-5 md:p-6">
      <div className="mb-8">
        <p className="text-sm text-muted-foreground">Glide feel</p>
        <h2 className="panel-title">
          Where they sit on the glide scale
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
          This chart combines category and feel ratings. Feel labels are relative to other
          pads in the database, so mouse skates, humidity, wear, and surface
          type can change the result.
        </p>
      </div>

      <div className="space-y-12">
        <div className="relative">
          <div className="grid h-14 grid-cols-6 overflow-hidden rounded-2xl border border-border bg-[linear-gradient(90deg,oklch(0.26_0.02_220),oklch(0.29_0.02_220),oklch(0.32_0.03_220),oklch(0.36_0.04_220),oklch(0.4_0.05_220),oklch(0.46_0.06_220))]">
            {SPEED_CONTROL_ZONES.map((zone) => (
              <div
                key={zone.label}
                className="flex items-center justify-center border-r border-border/60 px-2 text-center text-[11px] text-muted-foreground last:border-r-0 md:text-xs"
              >
                {zone.label}
              </div>
            ))}
          </div>

          <PadMarker
            label={left.name}
            brand={left.brand}
            position={leftPosition}
            side="top"
          />

          <PadMarker
            label={right.name}
            brand={right.brand}
            position={rightPosition}
            side="bottom"
          />
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <PositionSummary mode={mode} pad={left} position={leftPosition} />
          <PositionSummary mode={mode} pad={right} position={rightPosition} />
        </div>
      </div>
    </Card>
  )
}

function PadMarker({
  label,
  brand,
  position,
  side,
}: {
  label: string
  brand: string
  position: number
  side: "top" | "bottom"
}) {
  return (
    <div
      className={[
        "absolute z-10 flex -translate-x-1/2 flex-col items-center",
        side === "top" ? "top-7" : "bottom-7 flex-col-reverse",
      ].join(" ")}
      style={{ left: `${position}%` }}
    >
      <div className="h-8 w-px bg-primary" />

      <div className="rounded-full border border-border bg-card px-3 py-1.5 shadow-md shadow-black/10">
        <p className="whitespace-nowrap text-xs font-medium">
          {brand} {label}
        </p>
      </div>
    </div>
  )
}

function PositionSummary({
  mode,
  pad,
  position,
}: {
  mode: FeelScaleMode
  pad: Mousepad
  position: number
}) {
  return (
    <div className="rounded-2xl border border-border bg-background p-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm font-medium">
            {getMousepadFullName(pad)}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {getSpeedControlZoneLabel(position)}
          </p>
        </div>

        <div className="text-right">
          <p className="text-xl font-semibold">
            {formatFeelLabel(getCalibratedFeelValue(pad, "speed", mode), "speed")}
          </p>
          <p className="text-xs text-muted-foreground">
            {mode === "universal" ? "Cross-surface" : "Native"} glide feel
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {getCalibratedFeelValue(pad, "speed", mode).toFixed(1)}/10
          </p>
        </div>
      </div>
    </div>
  )
}
