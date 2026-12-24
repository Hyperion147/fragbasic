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
import { updateGuide } from "@/features/admin/editorial";
import {
  guideAdminKeys,
  useAdminGuides,
  useCreateGuide,
  useDeleteGuide,
} from "@/features/admin/editorial-hooks";
import { useAdminMe } from "@/features/admin/hooks";
import { useCmsAuthRedirect } from "@/features/admin/use-cms-auth-redirect";
import type { GuideWriteInput } from "@/schemas/guide";

export default function CmsGuidesPage() {
  const me = useAdminMe();
  const list = useAdminGuides(me.isSuccess);
  const create = useCreateGuide();
  const remove = useDeleteGuide();
  const queryClient = useQueryClient();
  const { notify } = useCmsToast();
  const [pendingId, setPendingId] = useState<string | null>(null);
  useCmsAuthRedirect(me.error, list.error);
  const rows = (list.data?.guides ?? []).map((row) => ({
    ...row,
    brand: typeof row.data.category === "string" ? row.data.category : undefined,
  }));

  return (
    <CmsListScreen
      eyebrow="Editorial"
      title="Guides"
      description={catalogRowCountLabel(rows.length)}
      createHref="/cms67/guides/new"
      createLabel="Add guide"
      loading={me.isLoading || (me.isSuccess && list.isLoading)}
      error={me.isError || list.isError ? "Could not load guides." : null}
      rows={rows}
      emptyLabel="No guides yet. Run the guide seed or add one here."
      editHref={(row) => `/cms67/guides/${row.id}`}
      liveHref={(row) =>
        row.status === "published" ? `/mousepads/guides/${row.slug}` : null
      }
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
          { status: "draft", data: cloneCatalogData(row.data, slug) } as GuideWriteInput,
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
        void updateGuide(row.id, { status: next, data: row.data } as GuideWriteInput)
          .then(async () => {
            await queryClient.invalidateQueries({ queryKey: guideAdminKeys.list });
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
