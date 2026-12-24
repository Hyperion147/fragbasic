"use client";

import { useRouter } from "next/navigation";

import { CmsEditorScreen } from "@/components/cms67/cms-editor-screen";
import { useCmsToast } from "@/components/cms67/cms-toast";
import { ComparisonEditor } from "@/features/admin/comparison-editor";
import { useCreateComparison } from "@/features/admin/editorial-hooks";
import { useAdminMe } from "@/features/admin/hooks";
import { useCmsAuthRedirect } from "@/features/admin/use-cms-auth-redirect";

export default function NewComparisonPage() {
  const router = useRouter();
  const me = useAdminMe();
  const create = useCreateComparison();
  const { notify } = useCmsToast();
  useCmsAuthRedirect(me.error);

  return (
    <CmsEditorScreen
      loading={me.isLoading}
      error={me.isError ? "Could not verify session." : null}
      eyebrow="Editorial"
      title="New comparison"
      description="Compare two pads by slug. References are checked against mousepads and glasspads."
    >
      <ComparisonEditor
        initialData={{ slug: "", title: "", leftSlug: "", rightSlug: "", excerpt: "", tags: [] }}
        initialStatus="draft"
        submitLabel="Create comparison"
        pending={create.isPending}
        error={create.error instanceof Error ? create.error.message : null}
        onSubmit={(payload) =>
          create.mutate(payload, {
            onSuccess: () => {
              notify("Comparison created", "success");
              router.push("/cms67/comparisons");
            },
            onError: (error) =>
              notify(error instanceof Error ? error.message : "Create failed", "error"),
          })
        }
      />
    </CmsEditorScreen>
  );
}
