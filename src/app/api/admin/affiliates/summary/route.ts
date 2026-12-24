import { jsonError, jsonOk } from "@/server/api";
import { requireAdmin } from "@/server/auth";
import { getClickSummary } from "@/server/affiliates/repo";

export async function GET() {
  if (!(await requireAdmin())) return jsonError("Unauthorized", 401);
  return jsonOk({ summary: await getClickSummary() });
}
