"use client";

import { useRouter } from "next/navigation";

import { CmsEditorScreen } from "@/components/cms67/cms-editor-screen";
import { useCmsToast } from "@/components/cms67/cms-toast";
import { BestPageEditor } from "@/features/admin/best-page-editor";
import { useCreateBestPage } from "@/features/admin/editorial-hooks";
import { useAdminMe } from "@/features/admin/hooks";
import { useCmsAuthRedirect } from "@/features/admin/use-cms-auth-redirect";

export default function NewBestPagePage() {
  const router = useRouter();
  const me = useAdminMe();
  const create = useCreateBestPage();
  const { notify } = useCmsToast();
  useCmsAuthRedirect(me.error);

  return (
    <CmsEditorScreen
      loading={me.isLoading}
      error={me.isError ? "Could not verify session." : null}
      eyebrow="Editorial"
      title="New best page"
      description="Build a buying guide and link its picks to catalog products."
    >
      <BestPageEditor
        initialData={{
          slug: "",
          title: "",
          eyebrow: "",
          description: "",
          badge: "",
          hero: "",
          thesis: "",
          story: [],
          rules: [],
          pickSlugs: [],
          keywords: [],
          productType: "mousepad",
        }}
        initialStatus="draft"
        submitLabel="Create best page"
        pending={create.isPending}
        error={create.error instanceof Error ? create.error.message : null}
        onSubmit={(payload) =>
          create.mutate(payload, {
            onSuccess: () => {
              notify("Best page created", "success");
              router.push("/cms67/best-pages");
            },
            onError: (error) =>
              notify(error instanceof Error ? error.message : "Create failed", "error"),
          })
        }
      />
    </CmsEditorScreen>
  );
}
