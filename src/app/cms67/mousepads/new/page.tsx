"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { CmsEditorScreen } from "@/components/cms67/cms-editor-screen";
import { useCmsToast } from "@/components/cms67/cms-toast";
import { createEmptyMousepad } from "@/features/admin/empty-mousepad";
import { useAdminMe, useCreateMousepad } from "@/features/admin/hooks";
import { MousepadEditor } from "@/features/admin/mousepad-editor";
import { useCmsAuthRedirect } from "@/features/admin/use-cms-auth-redirect";

export default function NewMousepadPage() {
  const router = useRouter();
  const [imageUploadId] = useState(() => `new-${crypto.randomUUID()}`);
  const me = useAdminMe();
  const create = useCreateMousepad();
  const { notify } = useCmsToast();
  useCmsAuthRedirect(me.error);

  return (
    <CmsEditorScreen
      loading={me.isLoading}
      error={me.isError ? "Could not verify session." : null}
      eyebrow="Catalog"
      title="Add mousepad"
      description="Create a validated mousepad record."
    >
      <MousepadEditor
        initialData={createEmptyMousepad()}
        initialStatus="draft"
        imageUploadId={imageUploadId}
        submitLabel="Create mousepad"
        pending={create.isPending}
        error={create.error instanceof Error ? create.error.message : null}
        onSubmit={(payload) =>
          create.mutate(payload, {
            onSuccess: () => {
              notify("Mousepad created", "success");
              router.push("/cms67/mousepads");
            },
            onError: (error) =>
              notify(error instanceof Error ? error.message : "Create failed", "error"),
          })
        }
      />
    </CmsEditorScreen>
  );
}
