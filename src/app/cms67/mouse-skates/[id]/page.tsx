"use client";

import { useParams, useRouter } from "next/navigation";

import { CmsEditorScreen } from "@/components/cms67/cms-editor-screen";
import { useCmsToast } from "@/components/cms67/cms-toast";
import { AccessoryEditor } from "@/features/admin/accessory-editor";
import {
  useAdminAccessory,
  useDeleteAccessory,
  useUpdateAccessory,
} from "@/features/admin/accessory-hooks";
import { useAdminMe } from "@/features/admin/hooks";
import { useCmsAuthRedirect } from "@/features/admin/use-cms-auth-redirect";

export default function EditMouseSkatePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const me = useAdminMe();
  const query = useAdminAccessory(id);
  const update = useUpdateAccessory(id);
  const remove = useDeleteAccessory();
  const { notify } = useCmsToast();
  useCmsAuthRedirect(me.error, query.error);
  const row = query.data?.accessory;

  return (
    <CmsEditorScreen
      loading={me.isLoading || query.isLoading}
      error={me.isError || query.isError || !row ? "Could not load this mouse-skate." : null}
      eyebrow="Catalog"
      title={row ? `Edit ${row.name}` : "Edit mouse-skate"}
      description={row ? `${row.brand} · ${row.slug}` : undefined}
      liveHref={
        row?.status === "published" ? `/accessories/mouse-skates/${row.slug}` : null
      }
      deleteLabel={row?.name}
      deletePending={remove.isPending || update.isPending}
      onDelete={
        row
          ? () =>
              remove.mutate(id, {
                onSuccess: () => {
                  notify(`Deleted ${row.name}`, "success");
                  router.push("/cms67/mouse-skates");
                },
                onError: (error) =>
                  notify(error instanceof Error ? error.message : "Delete failed", "error"),
              })
          : undefined
      }
    >
      {row ? (
        <AccessoryEditor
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
              onSuccess: () => notify("Mouse-skate saved", "success"),
              onError: (error) =>
                notify(error instanceof Error ? error.message : "Save failed", "error"),
            })
          }
        />
      ) : null}
    </CmsEditorScreen>
  );
}
