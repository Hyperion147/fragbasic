import { getSetupCatalog } from "@/server/catalog/setup";

export const revalidate = 86400;

export async function GET() {
  return Response.json(await getSetupCatalog());
}
