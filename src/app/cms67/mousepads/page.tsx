"use client";

import { useState } from "react";

import { CmsListScreen } from "@/components/cms67/cms-list-screen";
import { useCmsToast } from "@/components/cms67/cms-toast";
import {
  catalogRowCountLabel,
  cloneCatalogData,
  uniqueCopySlug,
} from "@/features/admin/catalog-display";
import { useCmsAuthRedirect } from "@/features/admin/use-cms-auth-redirect";
import {
  useAdminMe,
  useAdminMousepads,
  useCreateMousepad,
  useDeleteMousepad,
} from "@/features/admin/hooks";
import { updateMousepad } from "@/features/admin/api";
import { useQueryClient } from "@tanstack/react-query";
import { adminKeys } from "@/features/admin/hooks";
import type { MousepadWriteInput } from "@/schemas/mousepad";

export default function CmsMousepadsPage() {
  const me = useAdminMe();
  const list = useAdminMousepads(me.isSuccess);
  const create = useCreateMousepad();
  const remove = useDeleteMousepad();
  const queryClient = useQueryClient();
  const { notify } = useCmsToast();
  const [pendingId, setPendingId] = useState<string | null>(null);
  useCmsAuthRedirect(me.error, list.error);

  const rows = list.data?.mousepads ?? [];

  return (
    <CmsListScreen
      eyebrow="Catalog"
      title="Mousepads"
      description={`${catalogRowCountLabel(rows.length, "the catalog")}${me.data?.email ? ` · ${me.data.email}` : ""}`}
      createHref="/cms67/mousepads/new"
      createLabel="Add mousepad"
      loading={me.isLoading || (me.isSuccess && list.isLoading)}
      error={
        me.isError && me.error instanceof Error
          ? me.error.message
          : list.isError && list.error instanceof Error
            ? list.error.message
            : null
      }
      rows={rows}
      emptyLabel="No mousepads yet. Run seed or create one."
      editHref={(row) => `/cms67/mousepads/${row.id}`}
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
        const slug = uniqueCopySlug(
          row.slug,
          rows.map((item) => item.slug),
        );
        const data = cloneCatalogData(row.data, slug);
        setPendingId(row.id);
        create.mutate(
          { status: "draft", data } as MousepadWriteInput,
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
        void updateMousepad(row.id, {
          status: next,
          data: row.data,
        } as MousepadWriteInput)
          .then(async () => {
            await queryClient.invalidateQueries({ queryKey: adminKeys.mousepads });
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
