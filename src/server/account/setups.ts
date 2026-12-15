import { and, asc, eq, inArray } from "drizzle-orm";
import { db, withCatalogTransaction } from "@/db";
import { accountProfiles, accountSetups, accountSetupItems, glasspads, iems, mousepads, setupGearModels } from "@/db/schema";
import {
  indexEligibleReviewGear,
  isReviewDerivedGearId,
  parseReviewDerivedGearId,
  resolveSetupReviewGear,
  type SetupCategory,
  type SetupModel,
} from "@/features/setup-catalog/catalog";

export class InvalidSetupSelectionError extends Error {
  constructor(message = "Selected gear model is unavailable or ambiguous") {
    super(message);
    this.name = "InvalidSetupSelectionError";
  }
}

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

async function loadReviewCatalogRecords(
  executor: Pick<typeof db, "select">,
  padIds: string[],
  iemIds: string[],
) {
  const uniquePadIds = [...new Set(padIds)];
  const uniqueIemIds = [...new Set(iemIds)];
  const [cloth, glass, audio] = await Promise.all([
    uniquePadIds.length
      ? executor
          .select({ id: mousepads.id, slug: mousepads.slug, brand: mousepads.brand, name: mousepads.name, status: mousepads.status })
          .from(mousepads)
          .where(inArray(mousepads.id, uniquePadIds))
      : Promise.resolve([]),
    uniquePadIds.length
      ? executor
          .select({ id: glasspads.id, slug: glasspads.slug, brand: glasspads.brand, name: glasspads.name, status: glasspads.status })
          .from(glasspads)
          .where(inArray(glasspads.id, uniquePadIds))
      : Promise.resolve([]),
    uniqueIemIds.length
      ? executor
          .select({ id: iems.id, slug: iems.slug, brand: iems.brand, name: iems.name, status: iems.status })
          .from(iems)
          .where(and(inArray(iems.id, uniqueIemIds), eq(iems.status, "published")))
      : Promise.resolve([]),
  ]);
  return { cloth, glass, iems: audio };
}

async function resolveReviewSources(setups: AccountSetup[]) {
  const padIds: string[] = [];
  const iemIds: string[] = [];
  for (const setup of setups) {
    for (const gear of Object.values(setup.gear)) {
      if (!gear || !isReviewDerivedGearId(gear.id)) continue;
      const parsed = parseReviewDerivedGearId(gear.id);
      if (!parsed) continue;
      if (parsed.category === "mousepad") padIds.push(parsed.recordId);
      else iemIds.push(parsed.recordId);
    }
  }
  if (!padIds.length && !iemIds.length) return setups;

  const catalog = await loadReviewCatalogRecords(db, padIds, iemIds);
  return resolveSetupReviewGear(setups, catalog);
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

export async function replaceAccountSetup({ userId, setupId, name, visibility, selections }: {
  userId: string;
  setupId: string;
  name: string;
  visibility: "private" | "unlisted" | "public";
  selections: Partial<Record<SetupCategory, string>>;
}) {
  // Participate in the shared catalog advisory-lock transaction so setup
  // eligibility validation and gear_models upserts serialize with concurrent
  // catalog deletions and creations without introducing a second lock.
  return withCatalogTransaction(async () => {
    const [owned] = await db
      .select({ id: accountSetups.id })
      .from(accountSetups)
      .where(and(eq(accountSetups.id, setupId), eq(accountSetups.userId, userId)))
      .limit(1);
    if (!owned) return false;

    const padIds: string[] = [];
    const iemIds: string[] = [];
    const curatedIds: string[] = [];

    for (const [position, gearModelId] of Object.entries(selections)) {
      if (!gearModelId) continue;
      const parsed = parseReviewDerivedGearId(gearModelId);
      if (!parsed) {
        curatedIds.push(gearModelId);
        continue;
      }
      if (parsed.category !== position) throw new InvalidSetupSelectionError();
      if (parsed.category === "mousepad") padIds.push(parsed.recordId);
      else iemIds.push(parsed.recordId);
    }

    const [catalogRecords, existingRows, curatedRows] = await Promise.all([
      padIds.length || iemIds.length
        ? loadReviewCatalogRecords(db, padIds, iemIds)
        : Promise.resolve({ cloth: [], glass: [], iems: [] }),
      db
        .select({ position: accountSetupItems.position, gearModelId: accountSetupItems.gearModelId })
        .from(accountSetupItems)
        .where(eq(accountSetupItems.setupId, setupId)),
      curatedIds.length
        ? db
            .select({ id: setupGearModels.id, category: setupGearModels.category })
            .from(setupGearModels)
            .where(inArray(setupGearModels.id, curatedIds))
        : Promise.resolve([]),
    ]);

    const existingByPosition = new Map<string, string>(
      existingRows.map((row) => [row.position, row.gearModelId]),
    );
    const curatedById = new Map<string, string>(
      curatedRows.map((row) => [row.id, row.category]),
    );
    const resolvedReviewGear = indexEligibleReviewGear(catalogRecords);

    const reviewUpserts: {
      id: string;
      category: "mousepad" | "iem";
      brand: string;
      model: string;
      source: string;
      position: number;
    }[] = [];

    for (const [position, gearModelId] of Object.entries(selections)) {
      if (!gearModelId) continue;
      const parsed = parseReviewDerivedGearId(gearModelId);
      if (!parsed) {
        if (curatedById.get(gearModelId) !== position) {
          throw new InvalidSetupSelectionError();
        }
        continue;
      }

      const authoritative = resolvedReviewGear.get(gearModelId);
      if (authoritative) {
        reviewUpserts.push({
          id: gearModelId,
          category: authoritative.category,
          brand: authoritative.brand,
          model: authoritative.model,
          source: authoritative.source,
          position: 10000 + reviewUpserts.length,
        });
        continue;
      }

      if (existingByPosition.get(position) !== gearModelId) {
        throw new InvalidSetupSelectionError();
      }
    }

    for (const model of reviewUpserts) {
      await db
        .insert(setupGearModels)
        .values(model)
        .onConflictDoUpdate({
          target: setupGearModels.id,
          set: {
            brand: model.brand,
            model: model.model,
            source: model.source,
          },
          setWhere: eq(setupGearModels.category, model.category),
        });
    }

    await db.update(accountSetups).set({ name, visibility, updatedAt: new Date() })
      .where(and(eq(accountSetups.id, setupId), eq(accountSetups.userId, userId)));
    await db.delete(accountSetupItems).where(eq(accountSetupItems.setupId, setupId));
    const items = Object.entries(selections)
      .filter((entry): entry is [string, string] => Boolean(entry[1]))
      .map(([position, gearModelId]) => ({
        setupId,
        gearModelId,
        position: position as SetupCategory,
      }));
    if (items.length) await db.insert(accountSetupItems).values(items);
    return true;
  });
}
