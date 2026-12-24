"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import { CmsConfirmDialog } from "@/components/cms67/cms-confirm-dialog";
import { CmsPageHeader } from "@/components/cms67/cms-page-header";
import { CmsPageSkeleton } from "@/components/cms67/cms-loading";
import { Button } from "@/components/ui/button";

type Props = {
  loading: boolean;
  error?: string | null;
  eyebrow: string;
  title: string;
  description?: ReactNode;
  liveHref?: string | null;
  deleteLabel?: string;
  deletePending?: boolean;
  onDelete?: () => void;
  children: ReactNode;
};

export function CmsEditorScreen({
  loading,
  error,
  eyebrow,
  title,
  description,
  liveHref,
  deleteLabel,
  deletePending,
  onDelete,
  children,
}: Props) {
  if (loading) return <CmsPageSkeleton rows={8} />;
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
          <>
            {liveHref ? (
              <Button variant="outline" size="sm" asChild>
                <Link href={liveHref} target="_blank">
                  View live page
                </Link>
              </Button>
            ) : null}
            {onDelete && deleteLabel ? (
              <CmsConfirmDialog
                title={`Delete ${deleteLabel}?`}
                description="This removes the record from the CMS. Referring pages may block the delete until they are updated."
                pending={deletePending}
                trigger={
                  <Button variant="destructive" size="sm" disabled={deletePending}>
                    Delete
                  </Button>
                }
                onConfirm={onDelete}
              />
            ) : null}
          </>
        }
      />
      {children}
    </div>
  );
}
