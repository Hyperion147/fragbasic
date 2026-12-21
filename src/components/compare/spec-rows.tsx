import { RegionalPrice } from "@/components/regional-price";
import { Card } from "@/components/ui/card"
import {
  formatConfidenceLabel,
  formatEnvironmentLabel,
} from "@/lib/mousepads"
import { formatSize, formatValue } from "@/lib/utils/format"
import type { Mousepad } from "@/types/mousepad"

type Props = {
  left: Mousepad
  right: Mousepad
}

type SpecRow = {
  label: string
  left: React.ReactNode
  right: React.ReactNode
  note?: string
}

export function SpecRows({ left, right }: Props) {
  const leftMainSize = left.sizes[0]
  const rightMainSize = right.sizes[0]
  const leftGlassFinish =
    left.category === "glass" && left.glassSurfaceFinish
      ? left.glassSurfaceFinish === "unknown"
        ? "Unknown"
        : formatValue(left.glassSurfaceFinish)
      : "N/A"
  const rightGlassFinish =
    right.category === "glass" && right.glassSurfaceFinish
      ? right.glassSurfaceFinish === "unknown"
        ? "Unknown"
        : formatValue(right.glassSurfaceFinish)
      : "N/A"

  const rows: SpecRow[] = [
    {
      label: "Category",
      left: formatValue(left.category),
      right: formatValue(right.category),
    },
    {
      label: "Surface",
      left: formatValue(left.surface),
      right: formatValue(right.surface),
    },
    {
      label: "Glass finish",
      left: leftGlassFinish,
      right: rightGlassFinish,
      note: "Coated or treated glass usually adds a bit more texture and control than raw uncoated glass.",
    },
    {
      label: "Base",
      left: formatValue(left.base),
      right: formatValue(right.base),
    },
    {
      label: "Softness",
      left: formatValue(left.softness),
      right: formatValue(right.softness),
    },
    {
      label: "Main size",
      left: formatSize(leftMainSize),
      right: formatSize(rightMainSize),
    },
    {
      label: "Thickness",
      left: leftMainSize?.thickness ? `${leftMainSize.thickness}mm` : "Unknown",
      right: rightMainSize?.thickness
        ? `${rightMainSize.thickness}mm`
        : "Unknown",
    },
    {
      label: "Texture",
      left: formatValue(left.texture.feel),
      right: formatValue(right.texture.feel),
    },
    {
      label: "Sleeve friendly",
      left: left.texture.sleeveFriendly ? "Yes" : "No",
      right: right.texture.sleeveFriendly ? "Yes" : "No",
    },
    {
      label: "Noise level",
      left: formatValue(left.texture.noiseLevel),
      right: formatValue(right.texture.noiseLevel),
    },
    {
      label: "Humidity handling",
      left: formatEnvironmentLabel(left.environment.humidityResistance),
      right: formatEnvironmentLabel(right.environment.humidityResistance),
      note: "Important for Indian weather and sweaty hands.",
    },
    {
      label: "Sweat handling",
      left: formatEnvironmentLabel(left.environment.sweatResistance),
      right: formatEnvironmentLabel(right.environment.sweatResistance),
    },
    {
      label: "Dust / hair handling",
      left: formatEnvironmentLabel(left.environment.dustHairResistance),
      right: formatEnvironmentLabel(right.environment.dustHairResistance),
    },
    {
      label: "Washable",
      left: left.environment.washable ? "Yes" : "No",
      right: right.environment.washable ? "Yes" : "No",
    },
    {
      label: "India availability",
      left: formatValue(left.availability.india),
      right: formatValue(right.availability.india),
    },
    {
      label: "Price",
      left: <RegionalPrice product={`pad/${left.slug}`} inr={left.price.inr} usd={left.price.usd} />,
      right: <RegionalPrice product={`pad/${right.slug}`} inr={right.price.inr} usd={right.price.usd} />,
    },
    {
      label: "Data confidence",
      left: formatConfidenceLabel(left.feel.ratingConfidence),
      right: formatConfidenceLabel(right.feel.ratingConfidence),
      note: "Personal-tested data should be trusted more than community estimates.",
    },
  ]

  return (
    <Card className="overflow-hidden border-border bg-card">
      <div className="border-b border-border p-5 md:p-6">
        <p className="text-sm text-muted-foreground">Spec sheet</p>
        <h2 className="panel-title mt-1">
          Specs that actually matter
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
          The goal here is not to dump every spec, but to show the details that
          change how the pad feels, wears, and fits a competitive setup.
        </p>
      </div>

      <div className="hidden grid-cols-[220px_1fr_1fr] gap-6 p-5 md:grid border-b-2">
        <div className="compact-label">
          Attribute
        </div>
        <div className="text-sm font-medium text-foreground">
          {left.brand} {left.name}
        </div>
        <div className="text-sm font-medium text-foreground">
          {right.brand} {right.name}
        </div>
      </div>

      <div className="divide-y divide-border">
        {rows.map((row) => (
          <div
            key={row.label}
            className="grid gap-3 p-5 md:grid-cols-[220px_1fr_1fr] md:items-start md:gap-6"
          >
            <div>
              <p className="text-sm font-medium">{row.label}</p>
              {row.note ? (
                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                  {row.note}
                </p>
              ) : null}
            </div>

            <SpecValue name={`${left.brand} ${left.name}`} value={row.left} />
            <SpecValue name={`${right.brand} ${right.name}`} value={row.right} />
          </div>
        ))}
      </div>
    </Card>
  )
}

function SpecValue({
  name,
  value,
}: {
  name: string
  value: React.ReactNode
}) {
  return (
    <div>
      <p className="mb-1 text-xs text-muted-foreground md:hidden">{name}</p>
      <p className="text-sm font-medium text-foreground">{value}</p>
    </div>
  )
}
