import type { MousepadWriteInput } from "@/schemas/mousepad";
import { fetchAdminJson } from "./api";

export type AdminGlasspadRow = { id: string; slug: string; brand: string; name: string; status: "draft" | "published"; data: Record<string, unknown> };

export const fetchAdminGlasspads = () => fetchAdminJson<{ glasspads: AdminGlasspadRow[] }>("/api/admin/glasspads");
export const fetchAdminGlasspad = (id: string) => fetchAdminJson<{ glasspad: AdminGlasspadRow }>(`/api/admin/glasspads/${encodeURIComponent(id)}`);
export const createGlasspad = (payload: MousepadWriteInput) => fetchAdminJson<{ glasspad: AdminGlasspadRow }>("/api/admin/glasspads", { method: "POST", body: JSON.stringify(payload) });
export const updateGlasspad = (id: string, payload: MousepadWriteInput) => fetchAdminJson<{ glasspad: AdminGlasspadRow }>(`/api/admin/glasspads/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify(payload) });
export const deleteGlasspad = (id: string) => fetchAdminJson<{ ok: true; id: string }>(`/api/admin/glasspads/${encodeURIComponent(id)}`, { method: "DELETE" });