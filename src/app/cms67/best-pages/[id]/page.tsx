"use client";

import { useParams, useRouter } from "next/navigation";

import { CmsEditorScreen } from "@/components/cms67/cms-editor-screen";
import { useCmsToast } from "@/components/cms67/cms-toast";
import { BestPageEditor } from "@/features/admin/best-page-editor";
import {
  useAdminBestPage,
  useDeleteBestPage,
  useUpdateBestPage,
} from "@/features/admin/editorial-hooks";
import { useAdminMe } from "@/features/admin/hooks";
import { useCmsAuthRedirect } from "@/features/admin/use-cms-auth-redirect";

export default function EditBestPagePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const me = useAdminMe();
  const query = useAdminBestPage(id);
  const update = useUpdateBestPage(id);
  const remove = useDeleteBestPage();
  const { notify } = useCmsToast();
  useCmsAuthRedirect(me.error, query.error);
  const row = query.data?.bestPage;

  return (
    <CmsEditorScreen
      loading={me.isLoading || query.isLoading}
      error={me.isError || query.isError || !row ? "Could not load this best page." : null}
      eyebrow="Editorial"
      title={row ? `Edit ${row.title}` : "Edit best page"}
      description={row?.slug}
      liveHref={row?.status === "published" ? `/best/${row.slug}` : null}
      deleteLabel={row?.title}
      deletePending={remove.isPending || update.isPending}
      onDelete={
        row
          ? () =>
              remove.mutate(id, {
                onSuccess: () => {
                  notify(`Deleted ${row.title}`, "success");
                  router.push("/cms67/best-pages");
                },
                onError: (error) =>
                  notify(error instanceof Error ? error.message : "Delete failed", "error"),
              })
          : undefined
      }
    >
      {row ? (
        <BestPageEditor
          initialData={row.data}
          initialStatus={row.status}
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
              onSuccess: () => {
                notify("Best page saved", "success");
                router.push("/cms67/best-pages");
              },
              onError: (error) =>
                notify(error instanceof Error ? error.message : "Save failed", "error"),
            })
          }
        />
      ) : null}
    </CmsEditorScreen>
  );
}
