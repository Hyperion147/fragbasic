import { randomUUID } from "node:crypto";
import { eq, inArray, sql } from "drizzle-orm";
import postgres from "postgres";
import { describe, expect, it, test, vi } from "vitest";
import {
  assertConnectedDisposableDatabase,
  resolveDisposableDatabaseTarget,
} from "./disposable-test-db";
import { createEmptyGlasspad } from "@/features/admin/empty-glasspad";
import { createEmptyMousepad } from "@/features/admin/empty-mousepad";
import { iemFixture } from "../../e2e/fixtures/iem";
import { iemSchema } from "@/schemas/iem";
import { mousepadSchema } from "@/schemas/mousepad";

vi.mock("@/server/auth", () => ({
  requireAdmin: vi.fn(async () => ({ user: { role: "admin" } })),
}));
vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
  revalidateTag: vi.fn(),
  unstable_cache: (read: unknown) => read,
}));

// Match account-visibility.test.ts: when disposable DB testing is explicitly enabled,
// missing or invalid DATABASE_URL must fail loudly rather than silently skipping.
const isDisposableDbTestEnabled =
  process.env.E2E_DATABASE === "1" ||
  process.env.ACCOUNT_RLS_TEST_DATABASE_URL !== undefined;

function makeJsonRequest(body?: unknown, method = "POST") {
  return new Request("http://127.0.0.1/api/admin/test", {
    method,
    headers: body ? { "content-type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
}

async function waitForAdvisoryLockWaiter(
  coordinator: postgres.Sql,
  lockId: number,
  timeoutMs = 5000,
) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const waiters = await coordinator<{ pid: number }[]>`
      select pid from pg_locks
      where locktype = 'advisory'
        and granted = false
        and classid = 0
        and objid = ${lockId}
    `;
    if (waiters.length > 0) return;
    await new Promise<void>((resolve) => setImmediate(resolve));
  }
  throw new Error(`Timed out waiting for concurrent transaction to block on advisory lock ${lockId}`);
}

describe("setup catalog integration DB safety guard", () => {
  it("fails loudly when E2E_DATABASE=1 is enabled without a valid local disposable DATABASE_URL", () => {
    expect(() => resolveDisposableDatabaseTarget({ E2E_DATABASE: "1" })).toThrow(/DATABASE_URL/);
    expect(() =>
      resolveDisposableDatabaseTarget({
        E2E_DATABASE: "1",
        DATABASE_URL: "postgres://user:pw@prod.example.com:5432/fragbasic_test",
      }),
    ).toThrow(/non-local/);
    expect(() =>
      resolveDisposableDatabaseTarget({
        E2E_DATABASE: "1",
        DATABASE_URL: "postgres://fragbasic:pw@127.0.0.1:5432/fragbasic_prod",
      }),
    ).toThrow(/unapproved database name/);
  });

  it("rejects unexpected connected database identity, missing marker, or non-local server address", () => {
    expect(() =>
      assertConnectedDisposableDatabase(
        { db: "postgres", addr: "127.0.0.1", disposableMarker: true },
        "fragbasic_test",
        "setup catalog integrity",
      ),
    ).toThrow(/unexpected connected database/);
    expect(() =>
      assertConnectedDisposableDatabase(
        { db: "fragbasic_test", addr: "10.0.0.5", disposableMarker: false },
        "fragbasic_test",
        "setup catalog integrity",
      ),
    ).toThrow(/unexpected connected database/);
    expect(() =>
      assertConnectedDisposableDatabase(
        { db: "fragbasic_test", addr: "172.18.0.2", disposableMarker: false },
        "fragbasic_test",
        "setup catalog integrity",
      ),
    ).toThrow(/unexpected connected database/);
    expect(() =>
      assertConnectedDisposableDatabase(
        { db: "fragbasic_test", addr: "172.18.0.2", disposableMarker: true },
        "fragbasic_test",
        "setup catalog integrity",
      ),
    ).not.toThrow();
  });
});

test.skipIf(!isDisposableDbTestEnabled)(
  "setup catalog integrity: renames, preservation, ID reuse, collision delete protection, ownership, and concurrency",
  async () => {
    const target = resolveDisposableDatabaseTarget(process.env, {
      urlEnvVar: "DATABASE_URL",
      testLabel: "setup catalog integrity",
    });

    const [
      { CATALOG_WRITE_ADVISORY_LOCK_KEY, db },
      { accountProfiles, accountSetupItems, accountSetups, glasspads, iems, mousepads, setupGearModels },
      { getSetupCatalog },
      { getCatalogHealth },
      {
        InvalidSetupSelectionError,
        getAccountWorkspace,
        getPublicAccountProfile,
        replaceAccountSetup,
        updateAccountProfile,
      },
      { POST: postMousepad },
      { DELETE: deleteMousepadRoute },
      { POST: postGlasspad },
      { DELETE: deleteGlasspadRoute },
      { POST: postIem },
      { DELETE: deleteIemRoute },
    ] = await Promise.all([
      import("@/db"),
      import("@/db/schema"),
      import("@/server/catalog/setup"),
      import("@/server/catalog/health"),
      import("@/server/account/setups"),
      import("@/app/api/admin/mousepads/route"),
      import("@/app/api/admin/mousepads/[id]/route"),
      import("@/app/api/admin/glasspads/route"),
      import("@/app/api/admin/glasspads/[id]/route"),
      import("@/app/api/admin/iems/route"),
      import("@/app/api/admin/iems/[id]/route"),
    ]);

    const connectedRows = await db.execute<{ db: string; addr: string | null; disposableMarker: boolean }>(
      sql`select current_database() as db, host(inet_server_addr()) as addr, to_regclass('auth.disposable_test_database') is not null as "disposableMarker"`,
    );
    assertConnectedDisposableDatabase(connectedRows[0], target.database, "setup catalog integrity");

    const coordinator = postgres({ ...target, max: 2, prepare: false });
    const suffix = randomUUID().slice(0, 8);
    const userId = randomUUID();
    const otherUserId = randomUUID();
    const username = `integrity_${suffix}`;

    const padId = `pad-${suffix}`;
    const glassReuseId = `glass-reuse-${suffix}`;
    const iemId = `iem-${suffix}`;
    const freshPadId = `fresh-pad-${suffix}`;
    const freshGlassId = `fresh-glass-${suffix}`;
    const freshIemId = `fresh-iem-${suffix}`;
    const collisionPubId = `col-pub-${suffix}`;
    const collisionMixedId = `col-mix-${suffix}`;
    const raceDeleteFirstId = `race-del-${suffix}`;
    const raceSaveFirstId = `race-save-${suffix}`;
    const curatedMouseId = `mouse:curated-${suffix}`;

    const createdPadIds = [padId, freshPadId, collisionPubId, collisionMixedId, raceDeleteFirstId, raceSaveFirstId];
    const createdGlassIds = [glassReuseId, freshGlassId, collisionPubId, collisionMixedId, raceSaveFirstId];
    const createdIemIds = [iemId, freshIemId];
    const createdGearIds = [
      curatedMouseId,
      `mousepad:review:${padId}`,
      `mousepad:review:${glassReuseId}`,
      `mousepad:review:${collisionMixedId}`,
      `mousepad:review:${raceDeleteFirstId}`,
      `mousepad:review:${raceSaveFirstId}`,
      `iem:review:${iemId}`,
    ];

    const consensus = {
      summary: "Synthetic test fixture for setup catalog integrity.",
      commonComparisons: [],
      strengths: ["Consistent"],
      weaknesses: ["Synthetic"],
    };

    const buildCloth = (id: string, slug: string, brand: string, name: string) =>
      mousepadSchema.parse({ ...createEmptyMousepad(), id, slug, brand, name, communityConsensus: consensus });
    const buildGlass = (id: string, slug: string, brand: string, name: string) =>
      mousepadSchema.parse({ ...createEmptyGlasspad(), id, slug, brand, name, communityConsensus: consensus });
    const buildIem = (id: string, slug: string, brand: string, name: string) =>
      iemSchema.parse({ ...iemFixture, id, slug, brand, name });

    try {
      await db.execute(sql`insert into auth.users (id) values (${userId}), (${otherUserId})`);

      // Seed curated gear and initial published products.
      await db.insert(setupGearModels).values({
        id: curatedMouseId,
        category: "mouse",
        brand: "CuratedBrand",
        model: "CuratedMouse",
        source: "https://curated.example/mouse",
        position: 42,
      });

      const clothData = buildCloth(padId, `cloth-${suffix}`, "OldPadBrand", "OldPadName");
      const glassReuseData = buildGlass(glassReuseId, `glass-reuse-${suffix}`, "OldGlassBrand", "OldGlassName");
      const iemData = buildIem(iemId, `iem-${suffix}`, "OldIemBrand", "OldIemName");

      expect((await postMousepad(makeJsonRequest({ status: "published", data: clothData }))).status).toBe(201);
      expect((await postGlasspad(makeJsonRequest({ status: "published", data: glassReuseData }))).status).toBe(201);
      expect((await postIem(makeJsonRequest({ status: "published", data: iemData }))).status).toBe(201);

      // Bootstrap accounts & setups.
      const [ownerWorkspace, otherWorkspace] = await Promise.all([
        getAccountWorkspace(userId),
        getAccountWorkspace(otherUserId),
      ]);
      const setupId = ownerWorkspace.setups[0].id;
      const otherSetupId = otherWorkspace.setups[0].id;

      await updateAccountProfile(userId, {
        username,
        displayName: "Integrity User",
        bio: null,
        visibility: "private",
      });

      // Ownership enforcement: cannot save into another user's setup.
      const crossUserWrite = await replaceAccountSetup({
        userId,
        setupId: otherSetupId,
        name: "Hijacked",
        visibility: "public",
        selections: { mouse: curatedMouseId },
      });
      expect(crossUserWrite).toBe(false);
      expect((await getAccountWorkspace(otherUserId)).setups[0].name).toBe("Main setup");

      // Save owner's setup with curated mouse + published mousepad + published IEM.
      expect(
        await replaceAccountSetup({
          userId,
          setupId,
          name: "Main setup",
          visibility: "public",
          selections: {
            mouse: curatedMouseId,
            mousepad: `mousepad:review:${padId}`,
            iem: `iem:review:${iemId}`,
          },
        }),
      ).toBe(true);

      // Save glassReuseId into otherUser's setup so its review-derived gear_models row is persisted.
      expect(
        await replaceAccountSetup({
          userId: otherUserId,
          setupId: otherSetupId,
          name: "Main setup",
          visibility: "private",
          selections: { mousepad: `mousepad:review:${glassReuseId}` },
        }),
      ).toBe(true);

      // Account privacy: private profile must not be exposed even when setup is public.
      expect(await getPublicAccountProfile(username)).toBeNull();

      await updateAccountProfile(userId, {
        username,
        displayName: "Integrity User",
        bio: null,
        visibility: "public",
      });

      // Rename published mousepad and IEM (brand, name, and slug).
      await db
        .update(mousepads)
        .set({
          brand: "NewPadBrand",
          name: "NewPadName",
          slug: `cloth-renamed-${suffix}`,
          data: { ...clothData, brand: "NewPadBrand", name: "NewPadName", slug: `cloth-renamed-${suffix}` },
        })
        .where(eq(mousepads.id, padId));

      await db
        .update(iems)
        .set({
          brand: "NewIemBrand",
          name: "NewIemName",
          slug: `iem-renamed-${suffix}`,
          data: { ...iemData, brand: "NewIemBrand", name: "NewIemName", slug: `iem-renamed-${suffix}` },
        })
        .where(eq(iems.id, iemId));

      // Both private workspace and public profile immediately reflect renamed brand, model, and slug.
      const [workspaceAfterRename, publicAfterRename] = await Promise.all([
        getAccountWorkspace(userId),
        getPublicAccountProfile(username),
      ]);
      for (const setup of [workspaceAfterRename.setups[0], publicAfterRename!.setups[0]]) {
        expect(setup.gear.mouse).toEqual({
          id: curatedMouseId,
          brand: "CuratedBrand",
          model: "CuratedMouse",
          source: "https://curated.example/mouse",
        });
        expect(setup.gear.mousepad).toEqual({
          id: `mousepad:review:${padId}`,
          brand: "NewPadBrand",
          model: "NewPadName",
          source: `/mousepads/cloth-renamed-${suffix}`,
        });
        expect(setup.gear.iem).toEqual({
          id: `iem:review:${iemId}`,
          brand: "NewIemBrand",
          model: "NewIemName",
          source: `/iems/iem-renamed-${suffix}`,
        });
      }

      // Re-saving refreshes gear_models from authoritative catalog while keeping position/category intact.
      const [beforeResavePadRow] = await db.select().from(setupGearModels).where(eq(setupGearModels.id, `mousepad:review:${padId}`));
      await replaceAccountSetup({
        userId,
        setupId,
        name: "Main setup",
        visibility: "public",
        selections: {
          mouse: curatedMouseId,
          mousepad: `mousepad:review:${padId}`,
          iem: `iem:review:${iemId}`,
        },
      });
      const [afterResavePadRow] = await db.select().from(setupGearModels).where(eq(setupGearModels.id, `mousepad:review:${padId}`));
      const [curatedMouseRow] = await db.select().from(setupGearModels).where(eq(setupGearModels.id, curatedMouseId));
      expect(afterResavePadRow).toMatchObject({
        id: `mousepad:review:${padId}`,
        category: "mousepad",
        brand: "NewPadBrand",
        model: "NewPadName",
        source: `/mousepads/cloth-renamed-${suffix}`,
        position: beforeResavePadRow.position,
      });
      expect(curatedMouseRow).toMatchObject({
        id: curatedMouseId,
        brand: "CuratedBrand",
        model: "CuratedMouse",
        source: "https://curated.example/mouse",
        position: 42,
      });

      // Ordinary deletion of saved non-colliding mousepad, glasspad, and IEM succeeds and preserves snapshots.
      expect((await deleteMousepadRoute(makeJsonRequest(undefined, "DELETE"), { params: Promise.resolve({ id: padId }) })).status).toBe(200);
      expect((await deleteGlasspadRoute(makeJsonRequest(undefined, "DELETE"), { params: Promise.resolve({ id: glassReuseId }) })).status).toBe(200);
      expect((await deleteIemRoute(makeJsonRequest(undefined, "DELETE"), { params: Promise.resolve({ id: iemId }) })).status).toBe(200);

      const afterDeleted = await getAccountWorkspace(userId);
      expect(afterDeleted.setups[0].gear.mousepad).toEqual({
        id: `mousepad:review:${padId}`,
        brand: "NewPadBrand",
        model: "NewPadName",
        source: "",
      });
      expect(afterDeleted.setups[0].gear.iem).toEqual({
        id: `iem:review:${iemId}`,
        brand: "NewIemBrand",
        model: "NewIemName",
        source: "",
      });

      // Historical gear ID reuse is rejected (same-table AND cross-table) without altering saved gear.
      expect(
        (await postMousepad(makeJsonRequest({ status: "published", data: buildCloth(padId, `reused-cloth-${suffix}`, "OtherBrand", "OtherPad") }))).status,
      ).toBe(409);
      expect(
        (await postGlasspad(makeJsonRequest({ status: "published", data: buildGlass(padId, `reused-as-glass-${suffix}`, "OtherGlass", "OtherGlassPad") }))).status,
      ).toBe(409);
      expect(
        (await postMousepad(makeJsonRequest({ status: "published", data: buildCloth(glassReuseId, `reused-as-cloth-${suffix}`, "OtherCloth", "OtherClothPad") }))).status,
      ).toBe(409);
      expect(
        (await postIem(makeJsonRequest({ status: "published", data: buildIem(iemId, `reused-iem-${suffix}`, "OtherAudio", "OtherIEM") }))).status,
      ).toBe(409);

      // Ordinary creation and deletion for fresh non-conflicting products continue to work.
      expect((await postMousepad(makeJsonRequest({ status: "published", data: buildCloth(freshPadId, freshPadId, "Fresh", "Cloth") }))).status).toBe(201);
      expect((await postGlasspad(makeJsonRequest({ status: "published", data: buildGlass(freshGlassId, freshGlassId, "Fresh", "Glass") }))).status).toBe(201);
      expect((await postIem(makeJsonRequest({ status: "published", data: buildIem(freshIemId, freshIemId, "Fresh", "IEM") }))).status).toBe(201);
      expect((await deleteMousepadRoute(makeJsonRequest(undefined, "DELETE"), { params: Promise.resolve({ id: freshPadId }) })).status).toBe(200);
      expect((await deleteGlasspadRoute(makeJsonRequest(undefined, "DELETE"), { params: Promise.resolve({ id: freshGlassId }) })).status).toBe(200);
      expect((await deleteIemRoute(makeJsonRequest(undefined, "DELETE"), { params: Promise.resolve({ id: freshIemId }) })).status).toBe(200);

      // Insert historical colliding pad pairs: published/published and published/draft.
      const colPubCloth = buildCloth(collisionPubId, `col-pub-cloth-${suffix}`, "ColCloth", "ColClothPub");
      const colPubGlass = buildGlass(collisionPubId, `col-pub-glass-${suffix}`, "ColGlass", "ColGlassPub");
      const colMixCloth = buildCloth(collisionMixedId, `col-mix-cloth-${suffix}`, "ColCloth", "ColClothLive");
      const colMixGlass = buildGlass(collisionMixedId, `col-mix-glass-${suffix}`, "ColGlass", "ColGlassDraft");

      await db.insert(mousepads).values([
        { id: colPubCloth.id, slug: colPubCloth.slug, brand: colPubCloth.brand, name: colPubCloth.name, status: "published", data: colPubCloth },
        { id: colMixCloth.id, slug: colMixCloth.slug, brand: colMixCloth.brand, name: colMixCloth.name, status: "published", data: colMixCloth },
      ]);
      await db.insert(glasspads).values([
        { id: colPubGlass.id, slug: colPubGlass.slug, brand: colPubGlass.brand, name: colPubGlass.name, status: "published", data: colPubGlass },
        { id: colMixGlass.id, slug: colMixGlass.slug, brand: colMixGlass.brand, name: colMixGlass.name, status: "draft", data: colMixGlass },
      ]);

      // Catalog construction excludes both published/published and published/draft collisions.
      const catalog = await getSetupCatalog();
      expect(catalog.mousepad.some((item) => item.id === `mousepad:review:${collisionPubId}`)).toBe(false);
      expect(catalog.mousepad.some((item) => item.id === `mousepad:review:${collisionMixedId}`)).toBe(false);

      // Catalog health reports both collisions across all publication states.
      const health = await getCatalogHealth();
      expect(health.ok).toBe(false);
      expect(health.issues).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ level: "error", module: "mousepads", slug: colPubCloth.slug }),
          expect.objectContaining({ level: "error", module: "glasspads", slug: colPubGlass.slug }),
          expect.objectContaining({ level: "error", module: "mousepads", slug: colMixCloth.slug }),
          expect.objectContaining({ level: "error", module: "glasspads", slug: colMixGlass.slug }),
        ]),
      );

      // Selecting an ambiguous colliding ID as a NEW selection is rejected transactionally.
      await expect(
        replaceAccountSetup({
          userId,
          setupId,
          name: "Main setup",
          visibility: "public",
          selections: { mousepad: `mousepad:review:${collisionMixedId}` },
        }),
      ).rejects.toThrow(InvalidSetupSelectionError);

      // Simulate historically saved ambiguous gear: preserve metadata, strip link, allow retention, and block deleting either side.
      await db.insert(setupGearModels).values({
        id: `mousepad:review:${collisionMixedId}`,
        category: "mousepad",
        brand: "HistoricalBrand",
        model: "HistoricalModel",
        source: "/mousepads/historical-link",
        position: 10050,
      });
      await db.delete(accountSetupItems).where(eq(accountSetupItems.setupId, setupId));
      await db.insert(accountSetupItems).values({
        setupId,
        position: "mousepad",
        gearModelId: `mousepad:review:${collisionMixedId}`,
      });

      const resolvedAmbiguous = await getAccountWorkspace(userId);
      expect(resolvedAmbiguous.setups[0].gear.mousepad).toEqual({
        id: `mousepad:review:${collisionMixedId}`,
        brand: "HistoricalBrand",
        model: "HistoricalModel",
        source: "",
      });

      // Deleting EITHER side of a referenced historical collision must fail with 409 to prevent silent reassociation.
      expect(
        (await deleteMousepadRoute(makeJsonRequest(undefined, "DELETE"), { params: Promise.resolve({ id: collisionMixedId }) })).status,
      ).toBe(409);
      expect(
        (await deleteGlasspadRoute(makeJsonRequest(undefined, "DELETE"), { params: Promise.resolve({ id: collisionMixedId }) })).status,
      ).toBe(409);

      // Retaining previously saved ambiguous gear on edit succeeds and preserves historical gear_models metadata.
      expect(
        await replaceAccountSetup({
          userId,
          setupId,
          name: "Renamed setup",
          visibility: "public",
          selections: {
            mouse: curatedMouseId,
            mousepad: `mousepad:review:${collisionMixedId}`,
          },
        }),
      ).toBe(true);

      const [historicalRow] = await db
        .select()
        .from(setupGearModels)
        .where(eq(setupGearModels.id, `mousepad:review:${collisionMixedId}`));
      expect(historicalRow).toMatchObject({
        brand: "HistoricalBrand",
        model: "HistoricalModel",
        source: "/mousepads/historical-link",
        position: 10050,
      });

      // Deterministic concurrency verification (no arbitrary sleeps):
      // Ordering 1: Catalog deletion holds the shared advisory lock; concurrent replaceAccountSetup
      // must wait until deletion commits and then reject the deleted pad without creating a ghost gear_models row.
      expect(
        (await postMousepad(makeJsonRequest({ status: "published", data: buildCloth(raceDeleteFirstId, raceDeleteFirstId, "Race", "DeleteFirst") }))).status,
      ).toBe(201);

      let saveResultPromise!: Promise<boolean>;
      await coordinator.begin(async (tx) => {
        await tx`select pg_advisory_xact_lock(${CATALOG_WRITE_ADVISORY_LOCK_KEY})`;
        saveResultPromise = replaceAccountSetup({
          userId,
          setupId,
          name: "Race setup",
          visibility: "public",
          selections: { mousepad: `mousepad:review:${raceDeleteFirstId}` },
        });
        await waitForAdvisoryLockWaiter(coordinator, CATALOG_WRITE_ADVISORY_LOCK_KEY);
        await tx`delete from mousepads where id = ${raceDeleteFirstId}`;
      });

      await expect(saveResultPromise).rejects.toThrow(InvalidSetupSelectionError);
      expect(
        await db.select().from(setupGearModels).where(eq(setupGearModels.id, `mousepad:review:${raceDeleteFirstId}`)),
      ).toHaveLength(0);

      // Ordering 2: replaceAccountSetup saves first; concurrent delete waits on the same advisory lock,
      // then preserves gear_models so recreating that ID in the other pad table is rejected with 409.
      expect(
        (await postMousepad(makeJsonRequest({ status: "published", data: buildCloth(raceSaveFirstId, raceSaveFirstId, "Race", "SaveFirst") }))).status,
      ).toBe(201);
      expect(
        await replaceAccountSetup({
          userId,
          setupId,
          name: "Race saved first",
          visibility: "public",
          selections: { mousepad: `mousepad:review:${raceSaveFirstId}` },
        }),
      ).toBe(true);

      let deleteResultPromise!: Promise<Response>;
      await coordinator.begin(async (tx) => {
        await tx`select pg_advisory_xact_lock(${CATALOG_WRITE_ADVISORY_LOCK_KEY})`;
        deleteResultPromise = deleteMousepadRoute(makeJsonRequest(undefined, "DELETE"), {
          params: Promise.resolve({ id: raceSaveFirstId }),
        });
        await waitForAdvisoryLockWaiter(coordinator, CATALOG_WRITE_ADVISORY_LOCK_KEY);
      });
      expect((await deleteResultPromise).status).toBe(200);
      expect(
        (await postGlasspad(makeJsonRequest({ status: "published", data: buildGlass(raceSaveFirstId, `glass-${raceSaveFirstId}`, "RaceGlass", "Reused") }))).status,
      ).toBe(409);
    } finally {
      await coordinator.end();
      await db.delete(accountSetups).where(inArray(accountSetups.userId, [userId, otherUserId]));
      await db.delete(accountProfiles).where(inArray(accountProfiles.id, [userId, otherUserId]));
      await db.execute(sql`delete from auth.users where id in (${userId}, ${otherUserId})`);
      await db.delete(setupGearModels).where(inArray(setupGearModels.id, createdGearIds));
      await db.delete(mousepads).where(inArray(mousepads.id, createdPadIds));
      await db.delete(glasspads).where(inArray(glasspads.id, createdGlassIds));
      await db.delete(iems).where(inArray(iems.id, createdIemIds));
    }
  },
);
