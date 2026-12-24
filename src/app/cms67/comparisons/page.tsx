"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { CmsListScreen } from "@/components/cms67/cms-list-screen";
import { useCmsToast } from "@/components/cms67/cms-toast";
import {
  catalogRowCountLabel,
  cloneCatalogData,
  uniqueCopySlug,
} from "@/features/admin/catalog-display";
import { updateComparison } from "@/features/admin/editorial";
import {
  comparisonAdminKeys,
  useAdminComparisons,
  useCreateComparison,
  useDeleteComparison,
} from "@/features/admin/editorial-hooks";
import { useAdminMe } from "@/features/admin/hooks";
import { useCmsAuthRedirect } from "@/features/admin/use-cms-auth-redirect";
import type { ComparisonWriteInput } from "@/schemas/comparison";

export default function CmsComparisonsPage() {
  const me = useAdminMe();
  const list = useAdminComparisons(me.isSuccess);
  const create = useCreateComparison();
  const remove = useDeleteComparison();
  const queryClient = useQueryClient();
  const { notify } = useCmsToast();
  const [pendingId, setPendingId] = useState<string | null>(null);
  useCmsAuthRedirect(me.error, list.error);
  const rows = list.data?.comparisons ?? [];

  return (
    <CmsListScreen
      eyebrow="Editorial"
      title="Comparisons"
      description={catalogRowCountLabel(rows.length)}
      createHref="/cms67/comparisons/new"
      createLabel="Add comparison"
      loading={me.isLoading || (me.isSuccess && list.isLoading)}
      error={me.isError || list.isError ? "Could not load comparisons." : null}
      rows={rows}
      emptyLabel="No comparisons yet. Run the comparison seed."
      editHref={(row) => `/cms67/comparisons/${row.id}`}
      liveHref={(row) =>
        row.status === "published" ? `/mousepads/compare/${row.slug}` : null
      }
      brandFilter={false}
      pendingId={pendingId}
      onDelete={(row) => {
        setPendingId(row.id);
        remove.mutate(row.id, {
          onSuccess: () => notify(`Deleted ${row.title}`, "success"),
          onError: (error) =>
            notify(error instanceof Error ? error.message : "Delete failed", "error"),
          onSettled: () => setPendingId(null),
        });
      }}
      onDuplicate={(row) => {
        const slug = uniqueCopySlug(row.slug, rows.map((item) => item.slug));
        setPendingId(row.id);
        create.mutate(
          { status: "draft", data: cloneCatalogData(row.data, slug) } as ComparisonWriteInput,
          {
            onSuccess: () => notify(`Duplicated ${row.title} as a draft`, "success"),
            onError: (error) =>
              notify(error instanceof Error ? error.message : "Duplicate failed", "error"),
            onSettled: () => setPendingId(null),
          },
        );
      }}
      onTogglePublish={(row) => {
        const next = row.status === "published" ? "draft" : "published";
        setPendingId(row.id);
        void updateComparison(row.id, { status: next, data: row.data } as ComparisonWriteInput)
          .then(async () => {
            await queryClient.invalidateQueries({ queryKey: comparisonAdminKeys.list });
            notify(`${row.title} is now ${next}`, "success");
          })
          .catch((error: unknown) =>
            notify(error instanceof Error ? error.message : "Status update failed", "error"),
          )
          .finally(() => setPendingId(null));
      }}
    />
  );
}
