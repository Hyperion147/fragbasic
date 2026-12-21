import { ArrowRight } from "lucide-react"

import { Card } from "@/components/ui/card"
import { describeResult, formatResult, type Comparison } from "@/lib/compare"

export function VerdictPanel({ result }: { result: Comparison }) {
  const tactical = result.metric("tactical")
  const versatility = result.metric("versatility")

  return (
    <Card className="border-border bg-card p-5 md:p-6">
      <p className="text-sm text-muted-foreground">Final verdict</p>

      <h2 className="section-title mt-2 max-w-3xl">
        {describeResult("control", result.metric("control"))}
      </h2>

      <p className="mt-5 max-w-3xl leading-7 text-muted-foreground">
        {describeResult("speed", result.metric("speed"))}{" "}
        {describeResult("stopping power", result.metric("stoppingPower"))}{" "}
        {describeResult("humidity resistance", result.metric("humidityResistance"))}
      </p>

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <TakeawayCard
          label="Tactical FPS"
          value={formatResult(tactical)}
          body="Based on control (45%), stopping power (40%) and micro-adjustments (15%)."
        />
        <TakeawayCard
          label="Versatility"
          value={formatResult(versatility)}
          body="Based on micro-adjustments (35%), control (25%), speed (25%) and humidity resistance (15%)."
        />
      </div>
    </Card>
  )
}

function TakeawayCard({
  label,
  value,
  body,
}: {
  label: string
  value: string
  body: string
}) {
  return (
    <div className="rounded-md border border-border bg-background/70 p-4">
      <p className="compact-label">
        {label}
      </p>
      <div className="mt-3 flex items-start justify-between gap-3">
        <p className="text-lg font-semibold text-foreground">{value}</p>
        <ArrowRight className="mt-1 size-4 text-primary" />
      </div>
      <p className="mt-3 text-sm leading-6 text-muted-foreground">{body}</p>
    </div>
  )
}
