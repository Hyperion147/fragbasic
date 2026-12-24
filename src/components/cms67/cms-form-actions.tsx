"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";

type Props = {
  cancelHref: string;
  submitLabel: string;
  pending?: boolean;
  disabled?: boolean;
  extra?: ReactNode;
};

export function CmsFormActions({
  cancelHref,
  submitLabel,
  pending = false,
  disabled = false,
  extra,
}: Props) {
  return (
    <div className="sticky bottom-0 z-20 -mx-4 mt-6 border-t border-border/80 bg-background/92 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1">{extra}</div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button type="button" variant="outline" asChild>
            <Link href={cancelHref}>Cancel</Link>
          </Button>
          <Button type="submit" disabled={pending || disabled}>
            {pending ? "Saving..." : submitLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
