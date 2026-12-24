"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import { CmsCatalogTable } from "@/components/cms67/cms-catalog-table";
import { CmsPageHeader } from "@/components/cms67/cms-page-header";
import { CmsPageSkeleton } from "@/components/cms67/cms-loading";
import { Button } from "@/components/ui/button";
import type { CmsCatalogRow } from "@/features/admin/catalog-display";

type Props = {
  eyebrow: string;
  title: string;
  description: ReactNode;
  createHref: string;
  createLabel: string;
  loading: boolean;
  error?: string | null;
  rows: CmsCatalogRow[];
  emptyLabel: string;
  editHref: (row: CmsCatalogRow) => string;
  liveHref?: (row: CmsCatalogRow) => string | null;
  brandFilter?: boolean;
  onDelete?: (row: CmsCatalogRow) => void;
  onDuplicate?: (row: CmsCatalogRow) => void;
  onTogglePublish?: (row: CmsCatalogRow) => void;
  pendingId?: string | null;
};

export function CmsListScreen({
  eyebrow,
  title,
  description,
  createHref,
  createLabel,
  loading,
  error,
  rows,
  emptyLabel,
  editHref,
  liveHref,
  brandFilter,
  onDelete,
  onDuplicate,
  onTogglePublish,
  pendingId,
}: Props) {
  if (loading) return <CmsPageSkeleton />;
  if (error) {
    return (
      <p className="text-sm text-destructive" role="alert">
        {error}
      </p>
    );
  }

  return (
    <div className="space-y-6">
      <CmsPageHeader
        eyebrow={eyebrow}
        title={title}
        description={description}
        actions={
          <Button size="sm" asChild>
            <Link href={createHref}>{createLabel}</Link>
          </Button>
        }
      />
      <CmsCatalogTable
        rows={rows}
        emptyLabel={emptyLabel}
        editHref={editHref}
        liveHref={liveHref}
        brandFilter={brandFilter}
        onDelete={onDelete}
        onDuplicate={onDuplicate}
        onTogglePublish={onTogglePublish}
        pendingId={pendingId}
      />
    </div>
  );
}
