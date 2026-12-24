"use client";

import { useParams, useRouter } from "next/navigation";

import { CmsEditorScreen } from "@/components/cms67/cms-editor-screen";
import { useCmsToast } from "@/components/cms67/cms-toast";
import { ComparisonEditor } from "@/features/admin/comparison-editor";
import {
  useAdminComparison,
  useDeleteComparison,
  useUpdateComparison,
} from "@/features/admin/editorial-hooks";
import { useAdminMe } from "@/features/admin/hooks";
import { useCmsAuthRedirect } from "@/features/admin/use-cms-auth-redirect";

export default function EditComparisonPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const me = useAdminMe();
  const query = useAdminComparison(id);
  const update = useUpdateComparison(id);
  const remove = useDeleteComparison();
  const { notify } = useCmsToast();
  useCmsAuthRedirect(me.error, query.error);
  const row = query.data?.comparison;

  return (
    <CmsEditorScreen
      loading={me.isLoading || query.isLoading}
      error={me.isError || query.isError || !row ? "Could not load this comparison." : null}
      eyebrow="Editorial"
      title={row ? `Edit ${row.title}` : "Edit comparison"}
      description={row?.slug}
      liveHref={row?.status === "published" ? `/mousepads/compare/${row.slug}` : null}
      deleteLabel={row?.title}
      deletePending={remove.isPending || update.isPending}
      onDelete={
        row
          ? () =>
              remove.mutate(id, {
                onSuccess: () => {
                  notify(`Deleted ${row.title}`, "success");
                  router.push("/cms67/comparisons");
                },
                onError: (error) =>
                  notify(error instanceof Error ? error.message : "Delete failed", "error"),
              })
          : undefined
      }
    >
      {row ? (
        <ComparisonEditor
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
                notify("Comparison saved", "success");
                router.push("/cms67/comparisons");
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
