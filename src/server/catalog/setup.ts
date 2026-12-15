import { eq } from "drizzle-orm";
import { db } from "@/db";
import { glasspads, iems, mousepads, setupGearModels } from "@/db/schema";
import { buildSetupCatalog } from "@/features/setup-catalog/catalog";

function listPadSetupModels(table: typeof mousepads | typeof glasspads) {
  // Include all statuses so cross-table mousepad/glasspad ID collisions
  // (including published + draft) are excluded from selectable catalog options.
  return db.select({ id: table.id, slug: table.slug, brand: table.brand, name: table.name, status: table.status })
    .from(table)
    .orderBy(table.brand, table.name, table.id);
}

function listPublishedIemModels() {
  return db.select({ id: iems.id, slug: iems.slug, brand: iems.brand, name: iems.name, status: iems.status })
    .from(iems)
    .where(eq(iems.status, "published"))
    .orderBy(iems.brand, iems.name, iems.id);
}

export async function getSetupCatalog() {
  const [curated, cloth, glass, audio] = await Promise.all([
    db.select().from(setupGearModels).orderBy(setupGearModels.position, setupGearModels.id),
    listPadSetupModels(mousepads), listPadSetupModels(glasspads), listPublishedIemModels(),
  ]);
  return buildSetupCatalog(curated, [...cloth, ...glass], audio);
}
