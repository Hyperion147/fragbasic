import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export function MetricBar({
  value,
  max = 10,
  tone = "default",
  className,
}: {
  value: number;
  max?: number;
  tone?: "default" | "alt" | "muted";
  className?: string;
}) {
  const width = `${Math.max(0, Math.min(100, (value / max) * 100))}%`;

  return (
    <div className={cn("metric-track", className)}>
      <div
        className={cn(
          tone === "alt" ? "metric-fill-alt" : "metric-fill",
          tone === "muted" && "bg-muted-foreground",
        )}
        style={{ width }}
      />
    </div>
  );
}

export function MetricCell({
  label,
  value,
  suffix = "/10",
  hint,
  tone,
}: {
  label: string;
  value: number;
  suffix?: string;
  hint?: string;
  tone?: "default" | "alt" | "muted";
}) {
  return (
    <div className="min-w-36">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
        <span className="text-xs leading-5 text-muted-foreground">
          <span className="block">{label}</span>
          {hint ? <span className="block text-muted-foreground/80">{hint}</span> : null}
        </span>
        <span className="font-mono text-xs text-foreground">
          {value.toFixed(1)}
          {suffix}
        </span>
      </div>
      <MetricBar value={value} tone={tone} className="mt-1.5" />
    </div>
  );
}

export function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[130px_1fr] gap-4 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-foreground">{value}</span>
    </div>
  );
}

export function Disclosure({
  title,
  children,
  defaultOpen = false,
  soft = false,
}: {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
  soft?: boolean;
}) {
  return (
    <details
      open={defaultOpen}
      className={soft ? "group rounded-xl soft-panel" : "group data-panel"}
    >
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-4 py-3 text-sm font-semibold text-foreground sm:px-5">
        {title}
        <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
      </summary>
      <div className="p-3 shadow-[inset_0_1px_0_color-mix(in_srgb,var(--foreground)_5%,transparent)] sm:p-4">{children}</div>
    </details>
  );
}
