"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { CmsListScreen } from "@/components/cms67/cms-list-screen";
import { useCmsToast } from "@/components/cms67/cms-toast";
import { updateAccessory } from "@/features/admin/accessory";
import {
  accessoryAdminKeys,
  useAdminAccessories,
  useCreateAccessory,
  useDeleteAccessory,
} from "@/features/admin/accessory-hooks";
import {
  catalogRowCountLabel,
  cloneCatalogData,
  uniqueCopySlug,
} from "@/features/admin/catalog-display";
import { useAdminMe } from "@/features/admin/hooks";
import { useCmsAuthRedirect } from "@/features/admin/use-cms-auth-redirect";
import type { MouseSkateWriteInput } from "@/schemas/accessory";

export default function CmsMouseSkatesPage() {
  const me = useAdminMe();
  const list = useAdminAccessories(me.isSuccess);
  const create = useCreateAccessory();
  const remove = useDeleteAccessory();
  const queryClient = useQueryClient();
  const { notify } = useCmsToast();
  const [pendingId, setPendingId] = useState<string | null>(null);
  useCmsAuthRedirect(me.error, list.error);
  const rows = list.data?.accessories ?? [];

  return (
    <CmsListScreen
      eyebrow="Catalog"
      title="Mouse-skates"
      description={catalogRowCountLabel(rows.length)}
      createHref="/cms67/mouse-skates/new"
      createLabel="Add mouse-skate"
      loading={me.isLoading || (me.isSuccess && list.isLoading)}
      error={
        me.isError || list.isError
          ? list.error instanceof Error
            ? list.error.message
            : "Could not load mouse-skates."
          : null
      }
      rows={rows}
      emptyLabel="No mouse-skates yet. Run the accessory seed."
      editHref={(row) => `/cms67/mouse-skates/${row.id}`}
      liveHref={(row) =>
        row.status === "published" ? `/accessories/mouse-skates/${row.slug}` : null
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
          { status: "draft", data: cloneCatalogData(row.data, slug) } as MouseSkateWriteInput,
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
        void updateAccessory(row.id, { status: next, data: row.data } as MouseSkateWriteInput)
          .then(async () => {
            await queryClient.invalidateQueries({ queryKey: accessoryAdminKeys.list });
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
