"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { CmsListScreen } from "@/components/cms67/cms-list-screen";
import { useCmsToast } from "@/components/cms67/cms-toast";
import {
  cloneCatalogData,
  uniqueCopySlug,
} from "@/features/admin/catalog-display";
import { updateGlasspad } from "@/features/admin/glasspad";
import {
  glasspadAdminKeys,
  useAdminGlasspads,
  useCreateGlasspad,
  useDeleteGlasspad,
} from "@/features/admin/glasspad-hooks";
import { useAdminMe } from "@/features/admin/hooks";
import { useCmsAuthRedirect } from "@/features/admin/use-cms-auth-redirect";
import type { MousepadWriteInput } from "@/schemas/mousepad";

export default function CmsGlasspadsPage() {
  const me = useAdminMe();
  const list = useAdminGlasspads(me.isSuccess);
  const create = useCreateGlasspad();
  const remove = useDeleteGlasspad();
  const queryClient = useQueryClient();
  const { notify } = useCmsToast();
  const [pendingId, setPendingId] = useState<string | null>(null);
  useCmsAuthRedirect(me.error, list.error);
  const rows = list.data?.glasspads ?? [];

  return (
    <CmsListScreen
      eyebrow="Catalog"
      title="Glasspads"
      description={`${rows.length} ${rows.length === 1 ? "row" : "rows"} in the dedicated glasspad table`}
      createHref="/cms67/glasspads/new"
      createLabel="Add glasspad"
      loading={me.isLoading || (me.isSuccess && list.isLoading)}
      error={
        me.isError || list.isError
          ? list.error instanceof Error
            ? list.error.message
            : "Could not load glasspads."
          : null
      }
      rows={rows}
      emptyLabel="No glasspads yet. Run the glasspad seed."
      editHref={(row) => `/cms67/glasspads/${row.id}`}
      liveHref={(row) =>
        row.status === "published" ? `/mousepads/${row.slug}` : null
      }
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
          { status: "draft", data: cloneCatalogData(row.data, slug) } as MousepadWriteInput,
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
        void updateGlasspad(row.id, { status: next, data: row.data } as MousepadWriteInput)
          .then(async () => {
            await queryClient.invalidateQueries({ queryKey: glasspadAdminKeys.list });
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
