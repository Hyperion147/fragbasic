import { randomUUID } from "node:crypto";
import { eq, inArray, sql } from "drizzle-orm";
import { expect, test } from "vitest";
import { createEmptyGlasspad } from "@/features/admin/empty-glasspad";
import { createEmptyMousepad } from "@/features/admin/empty-mousepad";
import { iemFixture } from "../../e2e/fixtures/iem";
import { iemSchema } from "@/schemas/iem";
import { mousepadSchema } from "@/schemas/mousepad";

const ALLOWED_LOCAL_HOSTS = new Set(["127.0.0.1", "localhost"]);
const DISPOSABLE_DB_NAME_PATTERN = /^fragbasic(?:_[a-z0-9]+)*_(?:test|e2e|rls)$/;

const isDisposableDbConfigured =
  process.env.E2E_DATABASE === "1" && Boolean(process.env.DATABASE_URL?.trim());

function assertDisposableLocalDatabaseUrl(rawUrl: string | undefined) {
  if (process.env.E2E_DATABASE !== "1" || !rawUrl?.trim()) {
    throw new Error("Integration test requires E2E_DATABASE=1 and a local disposable DATABASE_URL.");
  }
  const parsed = new URL(rawUrl.trim());
  const database = parsed.pathname.slice(1);
  if (
    !["postgres:", "postgresql:"].includes(parsed.protocol) ||
    !ALLOWED_LOCAL_HOSTS.has(parsed.hostname.toLowerCase()) ||
    !DISPOSABLE_DB_NAME_PATTERN.test(database)
  ) {
    throw new Error("Refusing integration test against a non-local or unapproved database.");
  }
}

test.skipIf(!isDisposableDbConfigured)(
  "setup catalog integrity: renames, preservation, collisions, curated gear, and account privacy",
  async () => {
    assertDisposableLocalDatabaseUrl(process.env.DATABASE_URL);

    const [
      { db },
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
    ] = await Promise.all([
      import("@/db"),
      import("@/db/schema"),
      import("@/server/catalog/setup"),
      import("@/server/catalog/health"),
      import("@/server/account/setups"),
    ]);

    const suffix = randomUUID().slice(0, 8);
    const userId = randomUUID();
    const username = `integrity_${suffix}`;
    const padId = `pad-${suffix}`;
    const iemId = `iem-${suffix}`;
    const collisionPubId = `col-pub-${suffix}`;
    const collisionMixedId = `col-mix-${suffix}`;
    const curatedMouseId = `mouse:curated-${suffix}`;
    const createdPadIds = [padId, collisionPubId, collisionMixedId];
    const createdGlassIds = [collisionPubId, collisionMixedId];
    const createdGearIds = [
      curatedMouseId,
      `mousepad:review:${padId}`,
      `mousepad:review:${collisionMixedId}`,
      `iem:review:${iemId}`,
    ];

    const consensus = {
      summary: "Synthetic test fixture for setup catalog integrity.",
      commonComparisons: [],
      strengths: ["Consistent"],
      weaknesses: ["Synthetic"],
    };

    try {
      await db.execute(sql`insert into auth.users (id) values (${userId})`);

      // Seed curated gear, published review items, and colliding pad pairs.
      await db.insert(setupGearModels).values({
        id: curatedMouseId,
        category: "mouse",
        brand: "CuratedBrand",
        model: "CuratedMouse",
        source: "https://curated.example/mouse",
        position: 42,
      });

      const clothData = mousepadSchema.parse({
        ...createEmptyMousepad(),
        id: padId,
        slug: `cloth-${suffix}`,
        brand: "OldPadBrand",
        name: "OldPadName",
        communityConsensus: consensus,
      });
      await db.insert(mousepads).values({
        id: padId,
        slug: clothData.slug,
        brand: clothData.brand,
        name: clothData.name,
        status: "published",
        data: clothData,
      });

      const iemData = iemSchema.parse({
        ...iemFixture,
        id: iemId,
        slug: `iem-${suffix}`,
        brand: "OldIemBrand",
        name: "OldIemName",
      });
      await db.insert(iems).values({
        id: iemId,
        slug: iemData.slug,
        brand: iemData.brand,
        name: iemData.name,
        status: "published",
        data: iemData,
      });

      // Create user account & main setup via workspace bootstrap.
      const initialWorkspace = await getAccountWorkspace(userId);
      const setupId = initialWorkspace.setups[0].id;
      await updateAccountProfile(userId, {
        username,
        displayName: "Integrity User",
        bio: null,
        visibility: "private",
      });

      // Save setup with curated mouse + published mousepad + published IEM.
      const saved = await replaceAccountSetup({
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
      expect(saved).toBe(true);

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

      // Unpublish mousepad and delete IEM: saved equipment is preserved without broken links.
      await db.update(mousepads).set({ status: "draft" }).where(eq(mousepads.id, padId));
      await db.delete(iems).where(eq(iems.id, iemId));

      const afterUnavailable = await getAccountWorkspace(userId);
      expect(afterUnavailable.setups[0].gear.mousepad).toEqual({
        id: `mousepad:review:${padId}`,
        brand: "NewPadBrand",
        model: "NewPadName",
        source: "",
      });
      expect(afterUnavailable.setups[0].gear.iem).toEqual({
        id: `iem:review:${iemId}`,
        brand: "NewIemBrand",
        model: "NewIemName",
        source: "",
      });

      // Insert colliding pad pairs: published/published and published/draft.
      const colPubCloth = mousepadSchema.parse({
        ...createEmptyMousepad(),
        id: collisionPubId,
        slug: `col-pub-cloth-${suffix}`,
        brand: "ColCloth",
        name: "ColClothPub",
        communityConsensus: consensus,
      });
      const colPubGlass = mousepadSchema.parse({
        ...createEmptyGlasspad(),
        id: collisionPubId,
        slug: `col-pub-glass-${suffix}`,
        brand: "ColGlass",
        name: "ColGlassPub",
        communityConsensus: consensus,
      });
      const colMixCloth = mousepadSchema.parse({
        ...createEmptyMousepad(),
        id: collisionMixedId,
        slug: `col-mix-cloth-${suffix}`,
        brand: "ColCloth",
        name: "ColClothLive",
        communityConsensus: consensus,
      });
      const colMixGlass = mousepadSchema.parse({
        ...createEmptyGlasspad(),
        id: collisionMixedId,
        slug: `col-mix-glass-${suffix}`,
        brand: "ColGlass",
        name: "ColGlassDraft",
        communityConsensus: consensus,
      });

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

      // Simulate historically saved ambiguous gear: preserve metadata, strip link, allow retention without overwriting.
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

      // Retaining previously saved ambiguous gear on edit succeeds and preserves historical gear_models metadata.
      const retained = await replaceAccountSetup({
        userId,
        setupId,
        name: "Renamed setup",
        visibility: "public",
        selections: {
          mouse: curatedMouseId,
          mousepad: `mousepad:review:${collisionMixedId}`,
        },
      });
      expect(retained).toBe(true);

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
    } finally {
      await db.delete(accountSetups).where(eq(accountSetups.userId, userId));
      await db.delete(accountProfiles).where(eq(accountProfiles.id, userId));
      await db.execute(sql`delete from auth.users where id = ${userId}`);
      await db.delete(setupGearModels).where(inArray(setupGearModels.id, createdGearIds));
      await db.delete(mousepads).where(inArray(mousepads.id, createdPadIds));
      await db.delete(glasspads).where(inArray(glasspads.id, createdGlassIds));
      await db.delete(iems).where(eq(iems.id, iemId));
    }
  },
);
