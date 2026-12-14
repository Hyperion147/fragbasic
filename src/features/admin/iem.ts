import type { IemWriteInput } from "@/schemas/iem";
import { fetchAdminJson } from "./api";

export type AdminIemRow = {
    id: string;
    slug: string;
    brand: string;
    name: string;
    status: "draft" | "published";
    data: Record<string, unknown>;
};

export const fetchAdminIems = () => fetchAdminJson<{ iems: AdminIemRow[] }>("/api/admin/iems");
export const fetchAdminIem = (id: string) => fetchAdminJson<{ iem: AdminIemRow }>(`/api/admin/iems/${encodeURIComponent(id)}`);
export const createIem = (payload: IemWriteInput) => fetchAdminJson<{ iem: AdminIemRow }>("/api/admin/iems", { method: "POST", body: JSON.stringify(payload) });
export const updateIem = (id: string, payload: IemWriteInput) => fetchAdminJson<{ iem: AdminIemRow }>(`/api/admin/iems/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify(payload) });
export const deleteIem = (id: string) => fetchAdminJson<{ ok: true; id: string }>(`/api/admin/iems/${encodeURIComponent(id)}`, { method: "DELETE" });