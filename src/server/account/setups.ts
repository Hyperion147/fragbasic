import { and, asc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { accountProfiles, accountSetups, accountSetupItems, glasspads, iems, mousepads, setupGearModels } from "@/db/schema";
import { isReviewDerivedGearId, type SetupCategory, type SetupModel } from "@/features/setup-catalog/catalog";

export type AccountProfile = typeof accountProfiles.$inferSelect;
export type AccountSetup = typeof accountSetups.$inferSelect & {
  selections: Partial<Record<SetupCategory, string>>;
  gear: Partial<Record<SetupCategory, SetupModel>>;
};

const setupSelection = {
  setup: accountSetups,
  position: accountSetupItems.position,
  gearModelId: accountSetupItems.gearModelId,
  gearBrand: setupGearModels.brand,
  gearModel: setupGearModels.model,
  gearSource: setupGearModels.source,
};

function collectSetups(rows: { setup: typeof accountSetups.$inferSelect | null; position: string | null; gearModelId: string | null; gearBrand: string | null; gearModel: string | null; gearSource: string | null }[]) {
  const setups = new Map<string, AccountSetup>();
  for (const row of rows) {
    if (!row.setup) continue;
    const setup = setups.get(row.setup.id) ?? { ...row.setup, selections: {}, gear: {} };
    if (row.position && row.gearModelId) {
      const category = row.position as SetupCategory;
      setup.selections[category] = row.gearModelId;
      if (row.gearBrand && row.gearModel) setup.gear[category] = {
        id: row.gearModelId, brand: row.gearBrand, model: row.gearModel, source: row.gearSource ?? "",
      };
    }
    setups.set(row.setup.id, setup);
  }
  return [...setups.values()];
}

export async function ensureAccount(userId: string) {
  await db.insert(accountProfiles).values({ id: userId }).onConflictDoNothing();
  await db.insert(accountSetups).values({ userId, name: "Main setup" }).onConflictDoNothing();
}

async function resolveReviewSources(setups: AccountSetup[]) {
  const padIds: string[] = [];
  const iemIds: string[] = [];
  for (const setup of setups) {
    for (const gear of Object.values(setup.gear)) {
      if (!gear || !isReviewDerivedGearId(gear.id)) continue;
      if (gear.id.startsWith("mousepad:review:")) padIds.push(gear.id.slice("mousepad:review:".length));
      else if (gear.id.startsWith("iem:review:")) iemIds.push(gear.id.slice("iem:review:".length));
    }
  }
  if (!padIds.length && !iemIds.length) return setups;

  const [publishedPads, publishedGlass, publishedIems] = await Promise.all([
    padIds.length
      ? db.select({ id: mousepads.id, slug: mousepads.slug }).from(mousepads).where(and(inArray(mousepads.id, padIds), eq(mousepads.status, "published")))
      : Promise.resolve([]),
    padIds.length
      ? db.select({ id: glasspads.id, slug: glasspads.slug }).from(glasspads).where(and(inArray(glasspads.id, padIds), eq(glasspads.status, "published")))
      : Promise.resolve([]),
    iemIds.length
      ? db.select({ id: iems.id, slug: iems.slug }).from(iems).where(and(inArray(iems.id, iemIds), eq(iems.status, "published")))
      : Promise.resolve([]),
  ]);

  const padSlugs = new Map([...publishedPads, ...publishedGlass].map((row) => [row.id, row.slug]));
  const iemSlugs = new Map(publishedIems.map((row) => [row.id, row.slug]));

  for (const setup of setups) {
    for (const gear of Object.values(setup.gear)) {
      if (!gear || !isReviewDerivedGearId(gear.id)) continue;
      if (gear.id.startsWith("mousepad:review:")) {
        const slug = padSlugs.get(gear.id.slice("mousepad:review:".length));
        gear.source = slug ? `/mousepads/${encodeURIComponent(slug)}` : "";
      } else if (gear.id.startsWith("iem:review:")) {
        const slug = iemSlugs.get(gear.id.slice("iem:review:".length));
        gear.source = slug ? `/iems/${encodeURIComponent(slug)}` : "";
      }
    }
  }
  return setups;
}

export async function getAccountWorkspace(userId: string) {
  await ensureAccount(userId);
  const [profile, setupRows] = await Promise.all([
    db.query.accountProfiles.findFirst({ where: eq(accountProfiles.id, userId) }),
    db.select(setupSelection).from(accountSetups)
      .leftJoin(accountSetupItems, eq(accountSetupItems.setupId, accountSetups.id))
      .leftJoin(setupGearModels, eq(setupGearModels.id, accountSetupItems.gearModelId))
      .where(eq(accountSetups.userId, userId))
      .orderBy(asc(accountSetups.createdAt), asc(accountSetupItems.position)),
  ]);
  return { profile: profile!, setups: await resolveReviewSources(collectSetups(setupRows)) };
}

export async function getPublicAccountProfile(username: string) {
  const rows = await db.select({ profile: accountProfiles, ...setupSelection })
    .from(accountProfiles)
    .leftJoin(accountSetups, and(eq(accountSetups.userId, accountProfiles.id), eq(accountSetups.visibility, "public")))
    .leftJoin(accountSetupItems, eq(accountSetupItems.setupId, accountSetups.id))
    .leftJoin(setupGearModels, eq(setupGearModels.id, accountSetupItems.gearModelId))
    .where(and(eq(accountProfiles.username, username), eq(accountProfiles.visibility, "public")))
    .orderBy(asc(accountSetups.createdAt), asc(accountSetupItems.position));
  if (!rows.length) return null;
  return { profile: rows[0].profile, setups: await resolveReviewSources(collectSetups(rows)) };
}

export async function getAccountSetupSelections(userId: string, setupId: string) {
  const rows = await db.select({ position: accountSetupItems.position, gearModelId: accountSetupItems.gearModelId })
    .from(accountSetups)
    .innerJoin(accountSetupItems, eq(accountSetupItems.setupId, accountSetups.id))
    .where(and(eq(accountSetups.id, setupId), eq(accountSetups.userId, userId)));
  const selections: Partial<Record<SetupCategory, string>> = {};
  for (const row of rows) selections[row.position as SetupCategory] = row.gearModelId;
  return selections;
}

export async function createAccountSetup(userId: string, name: string) {
  await ensureAccount(userId);
  const [created] = await db.insert(accountSetups).values({ userId, name }).returning({ id: accountSetups.id });
  return created.id;
}

export async function updateAccountProfile(userId: string, values: { username: string | null; displayName: string | null; bio: string | null; visibility: "private" | "public" }) {
  await ensureAccount(userId);
  await db.update(accountProfiles).set({ ...values, updatedAt: new Date() }).where(eq(accountProfiles.id, userId));
}

export async function replaceAccountSetup({ userId, setupId, name, visibility, selections, models }: {
  userId: string;
  setupId: string;
  name: string;
  visibility: "private" | "unlisted" | "public";
  selections: Partial<Record<SetupCategory, string>>;
  models: (SetupModel & { category: SetupCategory })[];
}) {
  const owned = await db.query.accountSetups.findFirst({
    columns: { id: true },
    where: and(eq(accountSetups.id, setupId), eq(accountSetups.userId, userId)),
  });
  if (!owned) return false;
  await db.transaction(async (transaction) => {
    if (models.length) await transaction.insert(setupGearModels).values(models.map(({ category, ...model }, position) => ({
      ...model,
      category,
      position: 10000 + position,
    }))).onConflictDoNothing();
    await transaction.update(accountSetups).set({ name, visibility, updatedAt: new Date() })
      .where(and(eq(accountSetups.id, setupId), eq(accountSetups.userId, userId)));
    await transaction.delete(accountSetupItems).where(eq(accountSetupItems.setupId, setupId));
    const items = Object.entries(selections).map(([position, gearModelId]) => ({
      setupId,
      gearModelId,
      position: position as SetupCategory,
    }));
    if (items.length) await transaction.insert(accountSetupItems).values(items);
  });
  return true;
}
