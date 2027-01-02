"use client";

import dynamic from "next/dynamic";
import type { Mousepad } from "@/types/mousepad";

function ChartSkeleton() {
  return (
    <div
      className="h-[22rem] w-full animate-pulse rounded-md border border-border bg-card/60 sm:h-[26rem]"
      aria-hidden="true"
    />
  );
}

const DynamicMousepadFeelChart = dynamic(
  () =>
    import("@/components/mousepads/mousepad-feel-chart").then(
      (mod) => mod.MousepadFeelChart,
    ),
  { ssr: false, loading: () => <ChartSkeleton /> },
);

export function MousepadFeelChartLazy({ pad }: { pad: Mousepad }) {
  return <DynamicMousepadFeelChart pad={pad} />;
}
