"use client";

import {
  ActiveDot,
  Dot,
  EvilRadarChart,
  Legend,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  Tooltip,
} from "@/components/evilcharts/charts/radar-chart";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getMousepadChartColors } from "@/lib/mousepads";
import type { ListedPad } from "@/lib/mousepads/listed";

type Props = {
  mousepads: ListedPad[];
};

type EnvironmentChartRow = {
  metric: string;
} & Record<string, string | number>;

const environmentRows = [
  { label: "Humidity", key: "humidityResistance" },
  { label: "Sweat", key: "sweatResistance" },
  { label: "Dust / hair", key: "dustHairResistance" },
] as const;

export function MultiEnvironmentChart({ mousepads }: Props) {
  const data: EnvironmentChartRow[] = environmentRows.map((row) => {
    const values = Object.fromEntries(
      mousepads.map((mousepad) => [mousepad.slug, mousepad.environment[row.key]])
    );

    return {
      metric: row.label,
      ...values,
    };
  });

  const config: Record<
    string,
    { label: string; colors: { light: string[] } }
  > = Object.fromEntries(
    mousepads.map((mousepad, index) => {
      return [
        mousepad.slug,
        {
          label: mousepad.name,
          colors: {
            light: [getMousepadChartColors(index).stroke],
          },
        },
      ];
    })
  );

  return (
    <Card className="border-border bg-card">
      <CardHeader className="p-4 pb-2 sm:p-6 sm:pb-3">
        <CardTitle className="panel-title">
          Desk-condition handling
        </CardTitle>
        <CardDescription className="hidden sm:block">
          Compare how the selected pads handle humidity, sweat, and dust or
          hair buildup during normal use.
        </CardDescription>
      </CardHeader>

      <CardContent className="p-3 sm:p-6">
        <EvilRadarChart
          data={data}
          config={config}
          className="mx-auto aspect-square max-h-[21rem] bg-background/20 pb-4 sm:max-h-[30rem] sm:pb-8"
          chartProps={{ outerRadius: "68%" }}
        >
          <PolarGrid gridType="circle" />
          <PolarAngleAxis dataKey="metric" />
          <PolarRadiusAxis domain={[0, 10]} tickCount={6} />
          <Legend isClickable />
          <Tooltip variant="frosted-glass" />

          {mousepads.map((mousepad, index) => {
            const chartColors = getMousepadChartColors(index);

            return (
              <Radar
                key={mousepad.slug}
                dataKey={mousepad.slug}
                variant="lines"
                radarProps={{
                  stroke: chartColors.stroke,
                  fill: chartColors.fill,
                }}
                isClickable
              >
                <Dot variant="colored-border" />
                <ActiveDot variant="default" />
              </Radar>
            );
          })}
        </EvilRadarChart>
      </CardContent>
    </Card>
  );
}
