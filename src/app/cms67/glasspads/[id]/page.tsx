"use client";

import { useParams, useRouter } from "next/navigation";

import { CmsEditorScreen } from "@/components/cms67/cms-editor-screen";
import { useCmsToast } from "@/components/cms67/cms-toast";
import {
  useAdminGlasspad,
  useDeleteGlasspad,
  useUpdateGlasspad,
} from "@/features/admin/glasspad-hooks";
import { useAdminMe } from "@/features/admin/hooks";
import { MousepadEditor } from "@/features/admin/mousepad-editor";
import { useCmsAuthRedirect } from "@/features/admin/use-cms-auth-redirect";

export default function EditGlasspadPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const me = useAdminMe();
  const query = useAdminGlasspad(id);
  const update = useUpdateGlasspad(id);
  const remove = useDeleteGlasspad();
  const { notify } = useCmsToast();
  useCmsAuthRedirect(me.error, query.error);
  const row = query.data?.glasspad;

  return (
    <CmsEditorScreen
      loading={me.isLoading || query.isLoading}
      error={me.isError || query.isError || !row ? "Could not load this glasspad." : null}
      eyebrow="Catalog"
      title={row ? `Edit ${row.name}` : "Edit glasspad"}
      description={row ? `${row.brand} · ${row.slug}` : undefined}
      liveHref={row?.status === "published" ? `/mousepads/${row.slug}` : null}
      deleteLabel={row?.name}
      deletePending={remove.isPending || update.isPending}
      onDelete={
        row
          ? () =>
              remove.mutate(id, {
                onSuccess: () => {
                  notify(`Deleted ${row.name}`, "success");
                  router.push("/cms67/glasspads");
                },
                onError: (error) =>
                  notify(error instanceof Error ? error.message : "Delete failed", "error"),
              })
          : undefined
      }
    >
      {row ? (
        <MousepadEditor
          initialData={row.data as never}
          initialStatus={row.status}
          imageUploadId={id}
          uploadEndpoint="/api/admin/uploads/glasspads"
          uploadFieldName="glasspadId"
          cancelHref="/cms67/glasspads"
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
              onSuccess: () => notify("Glasspad saved", "success"),
              onError: (error) =>
                notify(error instanceof Error ? error.message : "Save failed", "error"),
            })
          }
        />
      ) : null}
    </CmsEditorScreen>
  );
}
