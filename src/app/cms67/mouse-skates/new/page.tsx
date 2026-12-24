"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { CmsEditorScreen } from "@/components/cms67/cms-editor-screen";
import { useCmsToast } from "@/components/cms67/cms-toast";
import { AccessoryEditor } from "@/features/admin/accessory-editor";
import { useCreateAccessory } from "@/features/admin/accessory-hooks";
import { createEmptyAccessory } from "@/features/admin/empty-accessory";
import { useAdminMe } from "@/features/admin/hooks";
import { useCmsAuthRedirect } from "@/features/admin/use-cms-auth-redirect";

export default function NewMouseSkatePage() {
  const router = useRouter();
  const [uploadId] = useState(() => `new-${crypto.randomUUID()}`);
  const me = useAdminMe();
  const create = useCreateAccessory();
  const { notify } = useCmsToast();
  useCmsAuthRedirect(me.error);

  return (
    <CmsEditorScreen
      loading={me.isLoading}
      error={me.isError ? "Could not verify session." : null}
      eyebrow="Catalog"
      title="Add mouse-skate"
      description="Create a validated mouse-skate record."
    >
      <AccessoryEditor
        initialData={createEmptyAccessory()}
        initialStatus="draft"
        imageUploadId={uploadId}
        submitLabel="Create mouse-skate"
        pending={create.isPending}
        error={create.error instanceof Error ? create.error.message : null}
        onSubmit={(payload) =>
          create.mutate(payload, {
            onSuccess: () => {
              notify("Mouse-skate created", "success");
              router.push("/cms67/mouse-skates");
            },
            onError: (error) =>
              notify(error instanceof Error ? error.message : "Create failed", "error"),
          })
        }
      />
    </CmsEditorScreen>
  );
}
