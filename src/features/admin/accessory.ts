import type { MouseSkateWriteInput } from "@/schemas/accessory";
import { fetchAdminJson } from "./api";

export type AdminAccessoryRow = {
  id: string;
  slug: string;
  brand: string;
  name: string;
  status: "draft" | "published";
  data: Record<string, unknown>;
};

export const fetchAdminAccessories = () => fetchAdminJson<{ accessories: AdminAccessoryRow[] }>("/api/admin/accessories");
export const fetchAdminAccessory = (id: string) => fetchAdminJson<{ accessory: AdminAccessoryRow }>(`/api/admin/accessories/${encodeURIComponent(id)}`);
export const createAccessory = (payload: MouseSkateWriteInput) => fetchAdminJson<{ accessory: AdminAccessoryRow }>("/api/admin/accessories", { method: "POST", body: JSON.stringify(payload) });
export const updateAccessory = (id: string, payload: MouseSkateWriteInput) => fetchAdminJson<{ accessory: AdminAccessoryRow }>(`/api/admin/accessories/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify(payload) });
export const deleteAccessory = (id: string) => fetchAdminJson<{ ok: true; id: string }>(`/api/admin/accessories/${encodeURIComponent(id)}`, { method: "DELETE" });