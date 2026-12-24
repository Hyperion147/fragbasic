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
import { useAdminMe } from "@/features/admin/hooks";
import { updateIem } from "@/features/admin/iem";
import {
  iemAdminKeys,
  useAdminIems,
  useCreateIem,
  useDeleteIem,
} from "@/features/admin/iem-hooks";
import { useCmsAuthRedirect } from "@/features/admin/use-cms-auth-redirect";
import type { IemWriteInput } from "@/schemas/iem";

export default function CmsIemsPage() {
  const me = useAdminMe();
  const list = useAdminIems(me.isSuccess);
  const create = useCreateIem();
  const remove = useDeleteIem();
  const queryClient = useQueryClient();
  const { notify } = useCmsToast();
  const [pendingId, setPendingId] = useState<string | null>(null);
  useCmsAuthRedirect(me.error, list.error);
  const rows = list.data?.iems ?? [];

  return (
    <CmsListScreen
      eyebrow="Catalog"
      title="IEMs"
      description={catalogRowCountLabel(rows.length)}
      createHref="/cms67/iems/new"
      createLabel="Add IEM"
      loading={me.isLoading || (me.isSuccess && list.isLoading)}
      error={
        me.isError || list.isError
          ? list.error instanceof Error
            ? list.error.message
            : "Could not load IEMs."
          : null
      }
      rows={rows}
      emptyLabel="No IEMs yet. Run the IEM seed."
      editHref={(row) => `/cms67/iems/${row.id}`}
      liveHref={(row) => (row.status === "published" ? `/iems/${row.slug}` : null)}
      pendingId={pendingId}
      onDelete={(row) => {
        setPendingId(row.id);
        remove.mutate(row.id, {
          onSuccess: () => notify(`Deleted ${row.name}`, "success"),
          onError: (error) =>
            notify(error instanceof Error ? error.message : "Delete failed", "error"),
          onSettled: () => setPendingId(null),
        });
      }}
      onDuplicate={(row) => {
        const slug = uniqueCopySlug(row.slug, rows.map((item) => item.slug));
        setPendingId(row.id);
        create.mutate(
          { status: "draft", data: cloneCatalogData(row.data, slug) } as IemWriteInput,
          {
            onSuccess: () => notify(`Duplicated ${row.name} as a draft`, "success"),
            onError: (error) =>
              notify(error instanceof Error ? error.message : "Duplicate failed", "error"),
            onSettled: () => setPendingId(null),
          },
        );
      }}
      onTogglePublish={(row) => {
        const next = row.status === "published" ? "draft" : "published";
        setPendingId(row.id);
        void updateIem(row.id, { status: next, data: row.data } as IemWriteInput)
          .then(async () => {
            await queryClient.invalidateQueries({ queryKey: iemAdminKeys.list });
            notify(`${row.name} is now ${next}`, "success");
          })
          .catch((error: unknown) =>
            notify(error instanceof Error ? error.message : "Status update failed", "error"),
          )
          .finally(() => setPendingId(null));
      }}
    />
  );
}
