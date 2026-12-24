import { revalidateCatalog } from "@/server/catalog/revalidate";

export function revalidateAffiliateSurfaces() {
  revalidateCatalog("mousepads", "glasspads", "iems", "accessories", "comparisons", "best-pages");
}
