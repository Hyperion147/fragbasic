"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { CmsEditorScreen } from "@/components/cms67/cms-editor-screen";
import { useCmsToast } from "@/components/cms67/cms-toast";
import { createEmptyGlasspad } from "@/features/admin/empty-glasspad";
import { useCreateGlasspad } from "@/features/admin/glasspad-hooks";
import { useAdminMe } from "@/features/admin/hooks";
import { MousepadEditor } from "@/features/admin/mousepad-editor";
import { useCmsAuthRedirect } from "@/features/admin/use-cms-auth-redirect";

export default function NewGlasspadPage() {
  const router = useRouter();
  const [uploadId] = useState(() => `new-${crypto.randomUUID()}`);
  const me = useAdminMe();
  const create = useCreateGlasspad();
  const { notify } = useCmsToast();
  useCmsAuthRedirect(me.error);

  return (
    <CmsEditorScreen
      loading={me.isLoading}
      error={me.isError ? "Could not verify session." : null}
      eyebrow="Catalog"
      title="Add glasspad"
      description="Create a validated glasspad record."
    >
      <MousepadEditor
        initialData={createEmptyGlasspad()}
        initialStatus="draft"
        imageUploadId={uploadId}
        uploadEndpoint="/api/admin/uploads/glasspads"
        uploadFieldName="glasspadId"
        cancelHref="/cms67/glasspads"
        submitLabel="Create glasspad"
        pending={create.isPending}
        error={create.error instanceof Error ? create.error.message : null}
        onSubmit={(payload) =>
          create.mutate(payload, {
            onSuccess: () => {
              notify("Glasspad created", "success");
              router.push("/cms67/glasspads");
            },
            onError: (error) =>
              notify(error instanceof Error ? error.message : "Create failed", "error"),
          })
        }
      />
    </CmsEditorScreen>
  );
}
