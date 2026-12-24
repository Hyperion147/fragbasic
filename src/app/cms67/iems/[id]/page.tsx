"use client";

import { useParams, useRouter } from "next/navigation";

import { CmsEditorScreen } from "@/components/cms67/cms-editor-screen";
import { useCmsToast } from "@/components/cms67/cms-toast";
import { useAdminMe } from "@/features/admin/hooks";
import { IemEditor } from "@/features/admin/iem-editor";
import { useAdminIem, useDeleteIem, useUpdateIem } from "@/features/admin/iem-hooks";
import { useCmsAuthRedirect } from "@/features/admin/use-cms-auth-redirect";

export default function EditIemPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const me = useAdminMe();
  const query = useAdminIem(id);
  const update = useUpdateIem(id);
  const remove = useDeleteIem();
  const { notify } = useCmsToast();
  useCmsAuthRedirect(me.error, query.error);
  const row = query.data?.iem;

  return (
    <CmsEditorScreen
      loading={me.isLoading || query.isLoading}
      error={me.isError || query.isError || !row ? "Could not load this IEM." : null}
      eyebrow="Catalog"
      title={row ? `Edit ${row.name}` : "Edit IEM"}
      description={row ? `${row.brand} · ${row.slug}` : undefined}
      liveHref={row?.status === "published" ? `/iems/${row.slug}` : null}
      deleteLabel={row?.name}
      deletePending={remove.isPending || update.isPending}
      onDelete={
        row
          ? () =>
              remove.mutate(id, {
                onSuccess: () => {
                  notify(`Deleted ${row.name}`, "success");
                  router.push("/cms67/iems");
                },
                onError: (error) =>
                  notify(error instanceof Error ? error.message : "Delete failed", "error"),
              })
          : undefined
      }
    >
      {row ? (
        <IemEditor
          initialData={row.data}
          initialStatus={row.status}
          imageUploadId={id}
          submitLabel="Save changes"
          pending={update.isPending || remove.isPending}
          error={
            update.error instanceof Error
              ? update.error.message
              : remove.error instanceof Error
                ? remove.error.message
                : null
          }
          onSubmit={(payload) =>
            update.mutate(payload, {
              onSuccess: () => notify("IEM saved", "success"),
              onError: (error) =>
                notify(error instanceof Error ? error.message : "Save failed", "error"),
            })
          }
        />
      ) : null}
    </CmsEditorScreen>
  );
}
