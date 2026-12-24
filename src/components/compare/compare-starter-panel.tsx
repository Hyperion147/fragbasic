"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getMousepadFullName } from "@/lib/mousepads";
import type { Mousepad } from "@/types/mousepad";

export function CompareStarterPanel({ pads }: { pads: Mousepad[] }) {
  const router = useRouter();
  const options = useMemo(
    () =>
      [...pads].sort((left, right) =>
        getMousepadFullName(left).localeCompare(getMousepadFullName(right)),
      ),
    [pads],
  );
  const [left, setLeft] = useState(options[0]?.slug ?? "");
  const [right, setRight] = useState(options[1]?.slug ?? "");

  return (
    <Card className="border-border bg-card p-5">
      <p className="compact-label">Build your own comparison</p>
      <h2 className="panel-title mt-2">Pick any two pads and compare them now</h2>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
        Published matchups are below. Use this builder when you want a custom
        side-by-side instead of a written review.
      </p>
      <div className="mt-5 grid gap-3 md:grid-cols-[1fr_1fr_auto] md:items-end">
        <PadSelect
          label="First pad"
          value={left}
          pads={options}
          blockedSlug={right}
          onChange={setLeft}
        />
        <PadSelect
          label="Second pad"
          value={right}
          pads={options}
          blockedSlug={left}
          onChange={setRight}
        />
        <Button
          disabled={!left || !right || left === right}
          onClick={() => {
            router.push(`/mousepads/compare/universal?pads=${left},${right}`);
          }}
        >
          Compare these pads
        </Button>
      </div>
    </Card>
  );
}

function PadSelect({
  label,
  value,
  pads,
  blockedSlug,
  onChange,
}: {
  label: string;
  value: string;
  pads: Mousepad[];
  blockedSlug: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block space-y-2 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger aria-label={label}>
          <SelectValue placeholder={label} />
        </SelectTrigger>
        <SelectContent>
          {pads
            .filter((pad) => pad.slug !== blockedSlug)
            .map((pad) => (
              <SelectItem key={pad.slug} value={pad.slug}>
                {getMousepadFullName(pad)}
              </SelectItem>
            ))}
        </SelectContent>
      </Select>
    </label>
  );
}
