"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { CmsEditorScreen } from "@/components/cms67/cms-editor-screen";
import { useCmsToast } from "@/components/cms67/cms-toast";
import { createEmptyIem } from "@/features/admin/empty-iem";
import { useAdminMe } from "@/features/admin/hooks";
import { IemEditor } from "@/features/admin/iem-editor";
import { useCreateIem } from "@/features/admin/iem-hooks";
import { useCmsAuthRedirect } from "@/features/admin/use-cms-auth-redirect";

export default function NewIemPage() {
  const router = useRouter();
  const [uploadId] = useState(() => `new-${crypto.randomUUID()}`);
  const me = useAdminMe();
  const create = useCreateIem();
  const { notify } = useCmsToast();
  useCmsAuthRedirect(me.error);

  return (
    <CmsEditorScreen
      loading={me.isLoading}
      error={me.isError ? "Could not verify session." : null}
      eyebrow="Catalog"
      title="Add IEM"
      description="Create a validated IEM record."
    >
      <IemEditor
        initialData={createEmptyIem()}
        initialStatus="draft"
        imageUploadId={uploadId}
        submitLabel="Create IEM"
        pending={create.isPending}
        error={create.error instanceof Error ? create.error.message : null}
        onSubmit={(payload) =>
          create.mutate(payload, {
            onSuccess: () => {
              notify("IEM created", "success");
              router.push("/cms67/iems");
            },
            onError: (error) =>
              notify(error instanceof Error ? error.message : "Create failed", "error"),
          })
        }
      />
    </CmsEditorScreen>
  );
}
