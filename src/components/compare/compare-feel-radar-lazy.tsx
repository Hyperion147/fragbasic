"use client";

import dynamic from "next/dynamic";
import type { Mousepad } from "@/types/mousepad";

function ChartSkeleton() {
  return (
    <div
      className="h-[22rem] w-full animate-pulse rounded-md border border-border bg-card/60 sm:h-[28rem]"
      aria-hidden="true"
    />
  );
}

const DynamicCompareFeelRadar = dynamic(
  () =>
    import("@/components/compare/compare-feel-radar").then(
      (mod) => mod.CompareFeelRadar,
    ),
  { ssr: false, loading: () => <ChartSkeleton /> },
);

export function CompareFeelRadarLazy({
  left,
  right,
}: {
  left: Mousepad;
  right: Mousepad;
}) {
  return <DynamicCompareFeelRadar left={left} right={right} />;
}
