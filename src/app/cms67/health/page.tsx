"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { CmsPageHeader } from "@/components/cms67/cms-page-header";
import { CmsPageSkeleton } from "@/components/cms67/cms-loading";
import { AdminApiError } from "@/features/admin/api";
import { CatalogHealthPanel } from "@/features/admin/catalog-health-panel";
import { useAdminMe } from "@/features/admin/hooks";

export default function CmsHealthPage() {
  const router = useRouter();
  const me = useAdminMe();

  useEffect(() => {
    if (me.error instanceof AdminApiError && me.error.status === 401) {
      router.replace("/cms67");
    }
  }, [me.error, router]);

  if (me.isLoading) {
    return <CmsPageSkeleton rows={4} />;
  }
  if (me.isError) {
    return (
      <p className="text-sm text-destructive" role="alert">
        Could not verify session.
      </p>
    );
  }

  return (
    <div className="space-y-6">
      <CmsPageHeader
        eyebrow="Operations"
        title="Catalog health"
        description="Schema, image URL, reference, and source-flag checks for every table-backed module."
      />
      <CatalogHealthPanel />
    </div>
  );
}
