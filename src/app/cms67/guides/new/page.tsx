"use client";

import { useRouter } from "next/navigation";

import { CmsEditorScreen } from "@/components/cms67/cms-editor-screen";
import { useCmsToast } from "@/components/cms67/cms-toast";
import { useCreateGuide } from "@/features/admin/editorial-hooks";
import { GuideEditor } from "@/features/admin/guide-editor";
import { useAdminMe } from "@/features/admin/hooks";
import { useCmsAuthRedirect } from "@/features/admin/use-cms-auth-redirect";

export default function NewGuidePage() {
  const router = useRouter();
  const me = useAdminMe();
  const create = useCreateGuide();
  const { notify } = useCmsToast();
  useCmsAuthRedirect(me.error);

  return (
    <CmsEditorScreen
      loading={me.isLoading}
      error={me.isError ? "Could not verify session." : null}
      eyebrow="Editorial"
      title="New guide"
      description="Write a long-form guide and link it to catalog pads."
    >
      <GuideEditor
        initialData={{
          slug: "",
          title: "",
          eyebrow: "",
          description: "",
          category: "",
          readingTime: 5,
          publishedAt: new Date().toISOString().slice(0, 10),
          intro: "",
          sections: [],
          takeaways: [],
          relatedPadSlugs: [],
          keywords: [],
        }}
        initialStatus="draft"
        submitLabel="Create guide"
        pending={create.isPending}
        error={create.error instanceof Error ? create.error.message : null}
        onSubmit={(payload) =>
          create.mutate(payload, {
            onSuccess: () => {
              notify("Guide created", "success");
              router.push("/cms67/guides");
            },
            onError: (error) =>
              notify(error instanceof Error ? error.message : "Create failed", "error"),
          })
        }
      />
    </CmsEditorScreen>
  );
}
