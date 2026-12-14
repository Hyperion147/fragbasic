import type { ComparisonWriteInput } from "@/schemas/comparison";
import type { BestPageWriteInput } from "@/schemas/best-page";
import type { GuideWriteInput } from "@/schemas/guide";
import { fetchAdminJson } from "./api";

export type AdminComparisonRow = {
  id: string;
  slug: string;
  title: string;
  leftSlug: string;
  rightSlug: string;
  status: "draft" | "published";
  data: Record<string, unknown>;
};

export type AdminBestPageRow = {
  id: string;
  slug: string;
  title: string;
  status: "draft" | "published";
  data: Record<string, unknown>;
};

export type AdminGuideRow = {
  id: string;
  slug: string;
  title: string;
  status: "draft" | "published";
  data: Record<string, unknown>;
  updatedAt?: string;
};

export const fetchAdminComparisons = () =>
  fetchAdminJson<{ comparisons: AdminComparisonRow[] }>("/api/admin/comparisons");
export const fetchAdminComparison = (id: string) =>
  fetchAdminJson<{ comparison: AdminComparisonRow }>(
    `/api/admin/comparisons/${encodeURIComponent(id)}`,
  );
export const createComparison = (payload: ComparisonWriteInput) =>
  fetchAdminJson<{ comparison: AdminComparisonRow }>("/api/admin/comparisons", {
    method: "POST",
    body: JSON.stringify(payload),
  });
export const updateComparison = (id: string, payload: ComparisonWriteInput) =>
  fetchAdminJson<{ comparison: AdminComparisonRow }>(
    `/api/admin/comparisons/${encodeURIComponent(id)}`,
    { method: "PATCH", body: JSON.stringify(payload) },
  );
export const deleteComparison = (id: string) =>
  fetchAdminJson<{ ok: true; id: string }>(
    `/api/admin/comparisons/${encodeURIComponent(id)}`,
    { method: "DELETE" },
  );

export const fetchAdminBestPages = () =>
  fetchAdminJson<{ bestPages: AdminBestPageRow[] }>("/api/admin/best-pages");
export const fetchAdminBestPage = (id: string) =>
  fetchAdminJson<{ bestPage: AdminBestPageRow }>(
    `/api/admin/best-pages/${encodeURIComponent(id)}`,
  );
export const createBestPage = (payload: BestPageWriteInput) =>
  fetchAdminJson<{ bestPage: AdminBestPageRow }>("/api/admin/best-pages", {
    method: "POST",
    body: JSON.stringify(payload),
  });
export const updateBestPage = (id: string, payload: BestPageWriteInput) =>
  fetchAdminJson<{ bestPage: AdminBestPageRow }>(
    `/api/admin/best-pages/${encodeURIComponent(id)}`,
    { method: "PATCH", body: JSON.stringify(payload) },
  );
export const deleteBestPage = (id: string) =>
  fetchAdminJson<{ ok: true; id: string }>(
    `/api/admin/best-pages/${encodeURIComponent(id)}`,
    { method: "DELETE" },
  );

export const fetchAdminGuides = () =>
  fetchAdminJson<{ guides: AdminGuideRow[] }>("/api/admin/guides");
export const fetchAdminGuide = (id: string) =>
  fetchAdminJson<{ guide: AdminGuideRow }>(
    `/api/admin/guides/${encodeURIComponent(id)}`,
  );
export const createGuide = (payload: GuideWriteInput) =>
  fetchAdminJson<{ guide: AdminGuideRow }>("/api/admin/guides", {
    method: "POST",
    body: JSON.stringify(payload),
  });
export const updateGuide = (id: string, payload: GuideWriteInput) =>
  fetchAdminJson<{ guide: AdminGuideRow }>(
    `/api/admin/guides/${encodeURIComponent(id)}`,
    { method: "PATCH", body: JSON.stringify(payload) },
  );
export const deleteGuide = (id: string) =>
  fetchAdminJson<{ ok: true; id: string }>(
    `/api/admin/guides/${encodeURIComponent(id)}`,
    { method: "DELETE" },
  );
