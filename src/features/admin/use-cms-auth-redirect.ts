"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { AdminApiError } from "@/features/admin/api";

export function useCmsAuthRedirect(...errors: unknown[]) {
  const router = useRouter();

  const unauthorized = errors.some(
    (error) => error instanceof AdminApiError && error.status === 401,
  );

  useEffect(() => {
    if (unauthorized) router.replace("/cms67");
  }, [router, unauthorized]);
}
