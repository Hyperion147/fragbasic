import { createHash, randomBytes, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres, { type Sql, type TransactionSql } from "postgres";
import { expect, test } from "vitest";
import {
  assertConnectedDisposableDatabase,
  resolveDisposableDatabaseTarget,
  type DisposableDatabaseTarget,
} from "./disposable-test-db";

const ALL_PUBLIC_TABLES = [
  "accounts",
  "affiliate_offers",
  "affiliate_store_settings",
  "best_pages",
  "comparisons",
  "gear_models",
  "glasspads",
  "guides",
  "iems",
  "mouse_skates",
  "mousepads",
  "outbound_clicks",
  "setup_items",
  "setups",
] as const;

const CATALOG_TABLES = [
  "best_pages",
  "comparisons",
  "glasspads",
  "guides",
  "iems",
  "mouse_skates",
  "mousepads",
] as const;

const SERVER_ONLY_TABLES = [
  "affiliate_offers",
  "affiliate_store_settings",
  "outbound_clicks",
] as const;

const LOCKED_TABLES = [...CATALOG_TABLES, ...SERVER_ONLY_TABLES] as const;

type AccountTable = "accounts" | "gear_models" | "setup_items" | "setups";

const TABLE_PRIVILEGES = [
  "SELECT",
  "INSERT",
  "UPDATE",
  "DELETE",
  "TRUNCATE",
  "REFERENCES",
  "TRIGGER",
] as const;

const EXPECTED_ACCOUNT_PRIVS: Record<
  "public" | "anon" | "authenticated",
  Record<AccountTable, readonly string[]>
> = {
  public: {
    accounts: [],
    setups: [],
    setup_items: [],
    gear_models: [],
  },
  anon: {
    accounts: ["SELECT"],
    setups: ["SELECT"],
    setup_items: ["SELECT"],
    gear_models: ["SELECT"],
  },
  authenticated: {
    accounts: ["SELECT", "UPDATE"],
    setups: ["SELECT", "INSERT", "UPDATE", "DELETE"],
    setup_items: ["SELECT", "INSERT", "UPDATE", "DELETE"],
    gear_models: ["SELECT"],
  },
};

const SAFE_IDENTIFIER_PATTERN = /^[a-z0-9_]+$/;
const DRIZZLE_DIR = path.resolve(process.cwd(), "drizzle");

const isDbTestConfigured =
  process.env.E2E_DATABASE === "1" ||
  process.env.ACCOUNT_RLS_TEST_DATABASE_URL !== undefined;

function generateDisposableDbName(prefix = "upgrade"): string {
  const suffix = randomBytes(6).toString("hex");
  return `fragbasic_${prefix}_${suffix}_rls`;
}

function generateAuthAdminRoleName(): string {
  const suffix = randomBytes(6).toString("hex");
  return `fragbasic_auth_admin_${suffix}`;
}

function assertSafeIdentifier(identifier: string, label: string): void {
  if (!SAFE_IDENTIFIER_PATTERN.test(identifier)) {
    throw new Error(`Invalid ${label} identifier: ${identifier}`);
  }
}

type OwnedResourceState = {
  name: string;
  created: boolean;
};

async function createMinimalAuthAdminRole(
  sql: Sql,
  roleName: string,
): Promise<OwnedResourceState> {
  assertSafeIdentifier(roleName, "role");
  const existing = await sql<{ exists: boolean }[]>`
    select exists(select 1 from pg_roles where rolname = ${roleName}) as exists
  `;
  if (existing[0]?.exists) {
    throw new Error(`Refusing to use or modify pre-existing role "${roleName}".`);
  }

  await sql.unsafe(
    `CREATE ROLE "${roleName}" NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;`,
  );
  const resource: OwnedResourceState = { name: roleName, created: true };
  try {
    await sql.unsafe(`
      REVOKE ALL ON SCHEMA public FROM "${roleName}";
      REVOKE ALL ON ALL TABLES IN SCHEMA public FROM "${roleName}";
      REVOKE ALL ON FUNCTION public.create_account_for_auth_user() FROM "${roleName}";
      GRANT USAGE ON SCHEMA auth TO "${roleName}";
      GRANT INSERT ON TABLE auth.users TO "${roleName}";
    `);
    return resource;
  } catch (error) {
    await cleanupMinimalAuthAdminRoleIfOwned(sql, resource).catch(() => {});
    throw error;
  }
}

async function cleanupMinimalAuthAdminRoleIfOwned(
  sql: Sql,
  resource: OwnedResourceState | null,
): Promise<void> {
  if (!resource?.created) return;
  assertSafeIdentifier(resource.name, "role");
  await sql.unsafe(`
    REVOKE ALL ON TABLE auth.users FROM "${resource.name}";
    REVOKE USAGE ON SCHEMA auth FROM "${resource.name}";
    DROP ROLE "${resource.name}";
  `);
}

async function createDisposableDatabase(
  adminClient: Sql,
  baseTarget: DisposableDatabaseTarget,
  dbName: string,
  testLabel: string,
): Promise<{ state: OwnedResourceState; target: DisposableDatabaseTarget }> {
  assertSafeIdentifier(dbName, "database");
  // Validate against the shared disposable database target guard.
  const target = resolveDisposableDatabaseTarget(
    {
      E2E_DATABASE: "1",
      TEST_UPGRADE_DATABASE_URL: `postgres://${encodeURIComponent(baseTarget.username)}:${encodeURIComponent(baseTarget.password)}@${baseTarget.host}:${baseTarget.port}/${dbName}`,
    },
    { urlEnvVar: "TEST_UPGRADE_DATABASE_URL", testLabel },
  );

  const existing = await adminClient<{ exists: boolean }[]>`
    select exists(select 1 from pg_database where datname = ${dbName}) as exists
  `;
  if (existing[0]?.exists) {
    throw new Error(`Refusing to use or drop pre-existing database "${dbName}".`);
  }

  await adminClient.unsafe(`CREATE DATABASE "${dbName}";`);
  return { state: { name: dbName, created: true }, target };
}

async function dropDisposableDatabaseIfOwned(
  adminClient: Sql,
  resource: OwnedResourceState | null,
): Promise<void> {
  if (!resource?.created) return;
  assertSafeIdentifier(resource.name, "database");
  await adminClient.unsafe(`DROP DATABASE "${resource.name}";`);
}

async function assertLockedDownPosture(
  sql: TransactionSql,
  {
    authAdminRole,
    existingDraftPadId,
    existingDraftIemId,
  }: {
    authAdminRole: string;
    existingDraftPadId?: string;
    existingDraftIemId?: string;
  },
) {
  // 1. Verify RLS is enabled on EVERY table in schema public (all 14 tables),
  //    not forced, and no client policies exist on catalog tables.
  const allPublicRlsRows = await sql<
    {
      relname: string;
      relrowsecurity: boolean;
      relforcerowsecurity: boolean;
    }[]
  >`
    select c.relname, c.relrowsecurity, c.relforcerowsecurity
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relkind in ('r', 'p')
    order by c.relname
  `;
  expect(allPublicRlsRows).toEqual(
    ALL_PUBLIC_TABLES.map((relname) => ({
      relname,
      relrowsecurity: true,
      relforcerowsecurity: false,
    })),
  );

  const catalogPolicies = await sql<{ tablename: string; policyname: string }[]>`
    select tablename, policyname
    from pg_policies
    where schemaname = 'public'
      and tablename = any(${[...LOCKED_TABLES]})
  `;
  expect(catalogPolicies).toEqual([]);

  // 2. Verify effective privileges (including inherited PUBLIC grants) are completely absent on catalog tables.
  for (const role of ["public", "anon", "authenticated"] as const) {
    for (const table of LOCKED_TABLES) {
      for (const priv of TABLE_PRIVILEGES) {
        const [{ allowed }] = await sql<{ allowed: boolean }[]>`
          select has_table_privilege(${role}, ${`public.${table}`}, ${priv}) as allowed
        `;
        expect(
          allowed,
          `${role} should not have ${priv} on public.${table}`,
        ).toBe(false);
      }
    }
  }

  // 3. Verify exact minimal effective privileges on account tables (including PUBLIC = none).
  for (const [role, tables] of Object.entries(EXPECTED_ACCOUNT_PRIVS)) {
    for (const [table, allowedPrivs] of Object.entries(tables)) {
      for (const priv of TABLE_PRIVILEGES) {
        const [{ allowed }] = await sql<{ allowed: boolean }[]>`
          select has_table_privilege(${role}, ${`public.${table}`}, ${priv}) as allowed
        `;
        expect(allowed, `${role} ${priv} on public.${table}`).toBe(
          allowedPrivs.includes(priv),
        );
      }
    }
  }

  // 4. Verify signup trigger function privileges are revoked from PUBLIC, anon, authenticated,
  //    and the function remains SECURITY DEFINER with empty search_path.
  const [fnMeta] = await sql<
    {
      prosecdef: boolean;
      proconfig: string[] | null;
      anonExec: boolean;
      authExec: boolean;
      publicExec: boolean;
      authAdminExec: boolean;
    }[]
  >`
    select
      p.prosecdef,
      p.proconfig,
      has_function_privilege('anon', 'public.create_account_for_auth_user()', 'EXECUTE') as "anonExec",
      has_function_privilege('authenticated', 'public.create_account_for_auth_user()', 'EXECUTE') as "authExec",
      has_function_privilege('public', 'public.create_account_for_auth_user()', 'EXECUTE') as "publicExec",
      has_function_privilege(${authAdminRole}, 'public.create_account_for_auth_user()', 'EXECUTE') as "authAdminExec"
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname = 'create_account_for_auth_user'
  `;
  expect(fnMeta).toEqual({
    prosecdef: true,
    proconfig: ['search_path=""'],
    anonExec: false,
    authExec: false,
    publicExec: false,
    authAdminExec: false,
  });

  // 5. Exercise account provisioning through a minimally privileged, non-owner role
  //    representative of Supabase Auth administration (no public schema or trigger EXECUTE grants).
  const userId = randomUUID();
  const [{ authAdminCanInsertAccounts }] = await sql<
    { authAdminCanInsertAccounts: boolean }[]
  >`
    select has_table_privilege(${authAdminRole}, 'public.accounts', 'INSERT') as "authAdminCanInsertAccounts"
  `;
  expect(authAdminCanInsertAccounts).toBe(false);

  await sql`set local role ${sql(authAdminRole)}`;
  await sql`
    insert into auth.users (id, raw_user_meta_data)
    values (${userId}, ${sql.json({ display_name: "Auth Admin Trigger User" })})
  `;
  await sql`reset role`;

  const [createdAccount] = await sql<
    { id: string; display_name: string | null; visibility: string }[]
  >`
    select id, display_name, visibility from public.accounts where id = ${userId}
  `;
  expect(createdAccount).toEqual({
    id: userId,
    display_name: "Auth Admin Trigger User",
    visibility: "private",
  });
  const [createdSetup] = await sql<
    { id: string; user_id: string; name: string; visibility: string }[]
  >`
    select id, user_id, name, visibility from public.setups where user_id = ${userId}
  `;
  expect(createdSetup).toMatchObject({
    user_id: userId,
    name: "Main setup",
    visibility: "private",
  });

  // 6. Verify 0001 account privacy still overrides public child setup visibility under anon/authenticated.
  await sql`update public.setups set visibility = 'public' where id = ${createdSetup.id}`;
  await sql`set local role anon`;
  expect(
    (await sql`select id from public.setups where id = ${createdSetup.id}`).count,
  ).toBe(0);
  await sql`reset role`;

  // 7. Verify server/owner role can read & mutate draft catalog rows.
  const draftId = existingDraftPadId ?? `lockdown-draft-${randomUUID()}`;
  if (!existingDraftPadId) {
    await sql`
      insert into public.mousepads (id, slug, brand, name, status, data)
      values (${draftId}, ${draftId}, 'Lockdown', 'Draft Pad', 'draft', '{}'::jsonb)
    `;
  }
  const [serverRead] = await sql<{ id: string; status: string }[]>`
    select id, status from public.mousepads where id = ${draftId}
  `;
  expect(serverRead).toEqual({ id: draftId, status: "draft" });

  // 8. Verify anon and authenticated roles are rejected on every catalog table.
  for (const role of ["anon", "authenticated"] as const) {
    await sql`set local role ${sql(role)}`;
    if (role === "authenticated") {
      await sql`select set_config('request.jwt.claim.sub', ${userId}, true)`;
    }

    for (const table of LOCKED_TABLES) {
      await expect(
        sql.savepoint((sp) => sp`select * from public.${sp(table)} limit 1`),
        `${role} SELECT on public.${table}`,
      ).rejects.toMatchObject({ code: "42501" });
    }

    if (existingDraftIemId) {
      await expect(
        sql.savepoint(
          (sp) => sp`select id from public.iems where id = ${existingDraftIemId}`,
        ),
        `${role} SELECT previously PUBLIC-readable draft IEM`,
      ).rejects.toMatchObject({ code: "42501" });
    }

    await expect(
      sql.savepoint(
        (sp) => sp`
          insert into public.mousepads (id, slug, brand, name, status, data)
          values (${`evil-${role}`}, ${`evil-${role}`}, 'X', 'Y', 'published', '{}'::jsonb)
        `,
      ),
      `${role} INSERT on public.mousepads`,
    ).rejects.toMatchObject({ code: "42501" });

    await expect(
      sql.savepoint(
        (sp) => sp`update public.mousepads set name = 'Tampered' where id = ${draftId}`,
      ),
      `${role} UPDATE on public.mousepads`,
    ).rejects.toMatchObject({ code: "42501" });

    await expect(
      sql.savepoint((sp) => sp`delete from public.mousepads where id = ${draftId}`),
      `${role} DELETE on public.mousepads`,
    ).rejects.toMatchObject({ code: "42501" });

    await sql`reset role`;
  }

  // 9. Verify server/owner role can clean up its own draft row.
  expect(
    (await sql`delete from public.mousepads where id = ${draftId}`).count,
  ).toBe(1);
}

async function verifyConnectedDisposableDb(
  client: Sql,
  target: DisposableDatabaseTarget,
  testLabel: string,
) {
  const [connected] = await client<
    { db: string; addr: string | null; disposableMarker: boolean }[]
  >`
    select
      current_database() as db,
      host(inet_server_addr()) as addr,
      to_regclass('auth.disposable_test_database') is not null as "disposableMarker"
  `;
  assertConnectedDisposableDatabase(connected, target.database, testLabel);
}

test.skipIf(!isDbTestConfigured)(
  "freshly migrated database enforces catalog lockdown, minimal account grants, and non-owner signup trigger",
  async () => {
    const target = resolveDisposableDatabaseTarget(process.env, {
      urlEnvVar: "ACCOUNT_RLS_TEST_DATABASE_URL",
      testLabel: "Catalog lockdown",
    });
    const client = postgres({ ...target, max: 1, prepare: false });
    const rollback = new Error("Roll back fresh catalog lockdown fixtures");
    let roleState: OwnedResourceState | null = null;

    try {
      await verifyConnectedDisposableDb(client, target, "Catalog lockdown");
      roleState = await createMinimalAuthAdminRole(client, generateAuthAdminRoleName());

      await expect(
        client.begin(async (sql) => {
          await assertLockedDownPosture(sql, { authAdminRole: roleState!.name });
          throw rollback;
        }),
      ).rejects.toBe(rollback);
    } finally {
      await cleanupMinimalAuthAdminRoleIfOwned(client, roleState).catch(() => {});
      await client.end();
    }
  },
);

test.skipIf(!isDbTestConfigured)(
  "upgrading from 0000 and 0001 strips pre-existing direct and inherited PUBLIC grants when applying 0002",
  async () => {
    const target = resolveDisposableDatabaseTarget(process.env, {
      urlEnvVar: "ACCOUNT_RLS_TEST_DATABASE_URL",
      testLabel: "Catalog upgrade",
    });
    const adminClient = postgres({ ...target, max: 1, prepare: false });
    let upgradeDbState: OwnedResourceState | null = null;
    let upgradeClient: Sql | null = null;
    let roleState: OwnedResourceState | null = null;

    try {
      await verifyConnectedDisposableDb(adminClient, target, "Catalog upgrade");

      const createdDb = await createDisposableDatabase(
        adminClient,
        target,
        generateDisposableDbName("upgrade"),
        "Catalog upgrade",
      );
      upgradeDbState = createdDb.state;
      const upgradeTarget = createdDb.target;

      upgradeClient = postgres({ ...upgradeTarget, max: 1, prepare: false });

      // Bootstrap disposable auth prerequisites and verify connected target.
      const bootstrapSql = readFileSync(
        path.resolve(process.cwd(), "scripts/test-db-bootstrap.sql"),
        "utf8",
      );
      await upgradeClient.unsafe(bootstrapSql);
      await verifyConnectedDisposableDb(
        upgradeClient,
        upgradeTarget,
        "Catalog upgrade",
      );

      // Apply migrations 0000 and 0001 and record them in drizzle.__drizzle_migrations.
      const journal = JSON.parse(
        readFileSync(path.join(DRIZZLE_DIR, "meta/_journal.json"), "utf8"),
      ) as { entries: Array<{ idx: number; tag: string; when: number }> };

      await upgradeClient.unsafe(`
        CREATE SCHEMA IF NOT EXISTS drizzle;
        CREATE TABLE drizzle.__drizzle_migrations (
          id serial PRIMARY KEY,
          hash text NOT NULL,
          created_at bigint
        );
      `);

      for (const entry of journal.entries.filter((e) => e.idx <= 1)) {
        const migrationSql = readFileSync(
          path.join(DRIZZLE_DIR, `${entry.tag}.sql`),
          "utf8",
        );
        await upgradeClient.unsafe(migrationSql);
        const hash = createHash("sha256").update(migrationSql).digest("hex");
        await upgradeClient`
          insert into drizzle.__drizzle_migrations (hash, created_at)
          values (${hash}, ${entry.when})
        `;
      }

      // Establish permissive pre-0002/0003 state simulating Supabase defaults + inherited PUBLIC grants
      // AND RLS disabled across all public tables (catalog + account).
      // Specifically revoke direct anon/authenticated grants on public.iems while leaving PUBLIC
      // granted so inherited PUBLIC access is independently proven before and after migration.
      await upgradeClient.unsafe(`
        ALTER TABLE public.accounts DISABLE ROW LEVEL SECURITY;
        ALTER TABLE public.setups DISABLE ROW LEVEL SECURITY;
        ALTER TABLE public.setup_items DISABLE ROW LEVEL SECURITY;
        ALTER TABLE public.gear_models DISABLE ROW LEVEL SECURITY;
        GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO PUBLIC, anon, authenticated;
        REVOKE ALL PRIVILEGES ON TABLE public.iems FROM anon, authenticated;
        GRANT EXECUTE ON FUNCTION public.create_account_for_auth_user() TO PUBLIC, anon, authenticated;
      `);

      const draftPadId = `upgrade-draft-pad-${randomUUID()}`;
      const draftIemId = `upgrade-draft-iem-${randomUUID()}`;
      await upgradeClient`
        insert into public.mousepads (id, slug, brand, name, status, data)
        values (${draftPadId}, ${draftPadId}, 'Pre0002', 'Draft Pad', 'draft', '{}'::jsonb)
      `;
      await upgradeClient`
        insert into public.iems (id, slug, brand, name, status, data)
        values (${draftIemId}, ${draftIemId}, 'Pre0002', 'Draft IEM', 'draft', '{}'::jsonb)
      `;

      // BEFORE 0002: prove permissive direct and inherited PUBLIC grants + draft exposure exist.
      const preRls = await upgradeClient<{ relrowsecurity: boolean }[]>`
        select c.relrowsecurity
        from pg_class c
        join pg_namespace n on n.oid = c.relnamespace
        where n.nspname = 'public'
          and c.relname = any(${[...CATALOG_TABLES]})
      `;
      expect(preRls.every((row) => row.relrowsecurity === false)).toBe(true);

      for (const table of CATALOG_TABLES) {
        const [privs] = await upgradeClient<
          { pubSel: boolean; anonSel: boolean; authDel: boolean }[]
        >`
          select
            has_table_privilege('public', ${`public.${table}`}, 'SELECT') as "pubSel",
            has_table_privilege('anon', ${`public.${table}`}, 'SELECT') as "anonSel",
            has_table_privilege('authenticated', ${`public.${table}`}, 'DELETE') as "authDel"
        `;
        expect(privs, `pre-0002 permissive grants on public.${table}`).toEqual({
          pubSel: true,
          anonSel: true,
          authDel: true,
        });
      }

      // Prove anon can read BOTH draft rows before 0002 (public.iems solely via inherited PUBLIC).
      await upgradeClient.begin(async (sql) => {
        await sql`set local role anon`;
        expect(
          (await sql`select id from public.mousepads where id = ${draftPadId}`)
            .count,
        ).toBe(1);
        expect(
          (await sql`select id from public.iems where id = ${draftIemId}`)
            .count,
        ).toBe(1);
      });

      const [preAccountWrite] = await upgradeClient<
        { anonInsertAccount: boolean; publicExecTrigger: boolean }[]
      >`
        select
          has_table_privilege('anon', 'public.accounts', 'INSERT') as "anonInsertAccount",
          has_function_privilege('public', 'public.create_account_for_auth_user()', 'EXECUTE') as "publicExecTrigger"
      `;
      expect(preAccountWrite).toEqual({
        anonInsertAccount: true,
        publicExecTrigger: true,
      });

      // Apply migration 0002 using Drizzle's real migrator on its own connection against drizzle/meta/_journal.json.
      const migrateClient = postgres({ ...upgradeTarget, max: 1, prepare: false });
      try {
        await migrate(drizzle(migrateClient), { migrationsFolder: DRIZZLE_DIR });
      } finally {
        await migrateClient.end();
      }

      const applied = await upgradeClient<{ count: string }[]>`
        select count(*)::text as count from drizzle.__drizzle_migrations
      `;
      expect(Number(applied[0]?.count)).toBe(journal.entries.length);

      // AFTER 0002: verify all permissive direct + inherited PUBLIC grants are gone,
      // draft rows are unreadable to anon/authenticated, account RLS & trigger still work.
      roleState = await createMinimalAuthAdminRole(
        upgradeClient,
        generateAuthAdminRoleName(),
      );
      const rollback = new Error("Roll back post-upgrade verification");
      await expect(
        upgradeClient.begin(async (sql) => {
          await assertLockedDownPosture(sql, {
            authAdminRole: roleState!.name,
            existingDraftPadId: draftPadId,
            existingDraftIemId: draftIemId,
          });
          throw rollback;
        }),
      ).rejects.toBe(rollback);
    } finally {
      if (upgradeClient) {
        await cleanupMinimalAuthAdminRoleIfOwned(upgradeClient, roleState).catch(() => {});
        await upgradeClient.end();
      }
      await dropDisposableDatabaseIfOwned(adminClient, upgradeDbState).catch(() => {});
      await adminClient.end();
    }
  },
);

test.skipIf(!isDbTestConfigured)(
  "refuses to modify or delete a pre-existing database or role",
  async () => {
    const target = resolveDisposableDatabaseTarget(process.env, {
      urlEnvVar: "ACCOUNT_RLS_TEST_DATABASE_URL",
      testLabel: "Lifecycle safety",
    });
    const adminClient = postgres({ ...target, max: 1, prepare: false });
    let ownedPreexistingDb: OwnedResourceState | null = null;
    let ownedPreexistingRole: OwnedResourceState | null = null;

    try {
      await verifyConnectedDisposableDb(adminClient, target, "Lifecycle safety");

      // Pre-create a database and role representing pre-existing cluster resources.
      const preexistingDbName = generateDisposableDbName("preexist");
      const dbSetup = await createDisposableDatabase(
        adminClient,
        target,
        preexistingDbName,
        "Lifecycle safety",
      );
      ownedPreexistingDb = dbSetup.state;

      const preexistingRoleName = generateAuthAdminRoleName();
      ownedPreexistingRole = await createMinimalAuthAdminRole(
        adminClient,
        preexistingRoleName,
      );

      // Attempt to reuse the same names: must abort without modifying or dropping them.
      const collidedDb: OwnedResourceState | null = null;
      try {
        await expect(
          createDisposableDatabase(
            adminClient,
            target,
            preexistingDbName,
            "Lifecycle safety",
          ),
        ).rejects.toThrow(/pre-existing database/);
      } finally {
        await dropDisposableDatabaseIfOwned(adminClient, collidedDb);
      }

      const collidedRole: OwnedResourceState | null = null;
      try {
        await expect(
          createMinimalAuthAdminRole(adminClient, preexistingRoleName),
        ).rejects.toThrow(/pre-existing role/);
      } finally {
        await cleanupMinimalAuthAdminRoleIfOwned(adminClient, collidedRole);
      }

      // Confirm both pre-existing resources are still intact.
      const [{ dbStillExists }] = await adminClient<{ dbStillExists: boolean }[]>`
        select exists(select 1 from pg_database where datname = ${preexistingDbName}) as "dbStillExists"
      `;
      const [{ roleStillExists }] = await adminClient<{ roleStillExists: boolean }[]>`
        select exists(select 1 from pg_roles where rolname = ${preexistingRoleName}) as "roleStillExists"
      `;
      expect(dbStillExists).toBe(true);
      expect(roleStillExists).toBe(true);
    } finally {
      await cleanupMinimalAuthAdminRoleIfOwned(adminClient, ownedPreexistingRole).catch(() => {});
      await dropDisposableDatabaseIfOwned(adminClient, ownedPreexistingDb).catch(() => {});
      await adminClient.end();
    }
  },
);

test.skipIf(!isDbTestConfigured)(
  "removes newly created temporary database and role after both successful and failed executions",
  async () => {
    const target = resolveDisposableDatabaseTarget(process.env, {
      urlEnvVar: "ACCOUNT_RLS_TEST_DATABASE_URL",
      testLabel: "Lifecycle cleanup",
    });
    const adminClient = postgres({ ...target, max: 1, prepare: false });

    try {
      await verifyConnectedDisposableDb(adminClient, target, "Lifecycle cleanup");

      for (const shouldFail of [false, true]) {
        const tempDbName = generateDisposableDbName("cleanup");
        const tempRoleName = generateAuthAdminRoleName();
        let dbState: OwnedResourceState | null = null;
        let roleState: OwnedResourceState | null = null;
        let tempClient: Sql | null = null;

        const runAttempt = async () => {
          try {
            const created = await createDisposableDatabase(
              adminClient,
              target,
              tempDbName,
              "Lifecycle cleanup",
            );
            dbState = created.state;
            roleState = await createMinimalAuthAdminRole(adminClient, tempRoleName);
            tempClient = postgres({ ...created.target, max: 1, prepare: false });
            await tempClient`select 1`;
            if (shouldFail) {
              throw new Error("Simulated test failure");
            }
          } finally {
            if (tempClient) {
              await tempClient.end();
            }
            await cleanupMinimalAuthAdminRoleIfOwned(adminClient, roleState);
            await dropDisposableDatabaseIfOwned(adminClient, dbState);
          }
        };

        if (shouldFail) {
          await expect(runAttempt()).rejects.toThrow("Simulated test failure");
        } else {
          await expect(runAttempt()).resolves.toBeUndefined();
        }

        const [{ dbRemaining }] = await adminClient<{ dbRemaining: boolean }[]>`
          select exists(select 1 from pg_database where datname = ${tempDbName}) as "dbRemaining"
        `;
        const [{ roleRemaining }] = await adminClient<{ roleRemaining: boolean }[]>`
          select exists(select 1 from pg_roles where rolname = ${tempRoleName}) as "roleRemaining"
        `;
        expect(dbRemaining, `shouldFail=${shouldFail} db`).toBe(false);
        expect(roleRemaining, `shouldFail=${shouldFail} role`).toBe(false);
      }
    } finally {
      await adminClient.end();
    }
  },
);
