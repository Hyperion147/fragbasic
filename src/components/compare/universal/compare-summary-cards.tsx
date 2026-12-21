import { MetricBar } from "@/components/data-display";
import type { Comparison } from "@/lib/compare";
import { getDefaultColorway, getMousepadFullName } from "@/lib/mousepads";

const summaryItems = [
  { label: "Speed", key: "speed" },
  { label: "Control", key: "control" },
  { label: "Stopping power", key: "stoppingPower" },
  { label: "Humidity resistance", key: "humidityResistance" },
  { label: "Micro-adjustments", key: "microAdjustments" },
] as const;

export function CompareSummaryCards({
  comparison,
}: {
  comparison: Comparison;
}) {
  return (
    <div
      tabIndex={0}
      role="region"
      aria-label="Comparison summary"
      className="data-scroll-container overflow-x-auto bg-card/35 shadow-[inset_0_1px_0_color-mix(in_srgb,var(--foreground)_5%,transparent)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      <table className="data-table min-w-[760px]">
        <thead>
          <tr>
            <th>Signal</th>
            <th>Top ratings</th>
            <th>Highest score</th>
            <th>Difference</th>
          </tr>
        </thead>
        <tbody>
          {summaryItems.map((item) => {
            const { top, label } = comparison.metric(item.key);

            return (
              <tr key={item.key}>
                <td className="font-medium text-foreground">{item.label}</td>
                <td>
                  <div className="flex flex-wrap gap-2">
                    {top.map(({ pad: mousepad, value }) => {
                      const color = getDefaultColorway(mousepad).color;

                      return (
                        <span
                          key={mousepad.slug}
                          className="inline-flex items-center gap-2 text-sm font-medium text-foreground"
                        >
                          <span
                            className="size-2.5 shrink-0 border border-border"
                            style={{ backgroundColor: color }}
                          />
                          {getMousepadFullName(mousepad)} · {value.toFixed(1)}
                          /10
                        </span>
                      );
                    })}
                  </div>
                </td>
                <td>
                  <MetricBar value={top[0].value} className="w-40" />
                </td>
                <td className="text-muted-foreground">{label}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
