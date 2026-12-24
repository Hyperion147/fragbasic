"use client";

import { useParams, useRouter } from "next/navigation";

import { CmsEditorScreen } from "@/components/cms67/cms-editor-screen";
import { useCmsToast } from "@/components/cms67/cms-toast";
import {
  useAdminMe,
  useAdminMousepad,
  useDeleteMousepad,
  useUpdateMousepad,
} from "@/features/admin/hooks";
import { MousepadEditor } from "@/features/admin/mousepad-editor";
import { useCmsAuthRedirect } from "@/features/admin/use-cms-auth-redirect";

export default function EditMousepadPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const router = useRouter();
  const me = useAdminMe();
  const query = useAdminMousepad(id);
  const update = useUpdateMousepad(id);
  const remove = useDeleteMousepad();
  const { notify } = useCmsToast();
  useCmsAuthRedirect(me.error, query.error);

  const row = query.data?.mousepad;
  const invalid = row && (!row.data || typeof row.data !== "object");

  return (
    <CmsEditorScreen
      loading={me.isLoading || query.isLoading}
      error={
        me.isError || query.isError || !row
          ? "Could not load this mousepad."
          : invalid
            ? "This row contains invalid catalog data."
            : null
      }
      eyebrow="Catalog"
      title={row ? `Edit ${row.name}` : "Edit mousepad"}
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
                  router.push("/cms67/mousepads");
                },
                onError: (error) =>
                  notify(error instanceof Error ? error.message : "Delete failed", "error"),
              })
          : undefined
      }
    >
      {row && !invalid ? (
        <MousepadEditor
          initialData={row.data as never}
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
              onSuccess: () => notify("Mousepad saved", "success"),
              onError: (error) =>
                notify(error instanceof Error ? error.message : "Save failed", "error"),
            })
          }
        />
      ) : null}
    </CmsEditorScreen>
  );
}
