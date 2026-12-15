import { randomUUID } from "node:crypto";
import postgres, { type TransactionSql } from "postgres";
import { describe, expect, it, test } from "vitest";

const ALLOWED_LOCAL_HOSTS = new Set(["127.0.0.1", "localhost"]);
const ALLOWED_PROTOCOLS = new Set(["postgres:", "postgresql:"]);
const DISPOSABLE_DB_NAME_PATTERN = /^fragbasic(?:_[a-z0-9]+)*_(?:test|e2e|rls)$/;

export type RlsTestConnectionOptions = {
  host: string;
  port: number;
  database: string;
  username: string;
  password: string;
};

export function resolveRlsTestDatabaseTarget(
  env: Record<string, string | undefined>,
): RlsTestConnectionOptions {
  if (env.E2E_DATABASE !== "1") {
    throw new Error("RLS test requires E2E_DATABASE=1 to target a disposable database.");
  }

  const rawUrl = env.ACCOUNT_RLS_TEST_DATABASE_URL?.trim();
  if (!rawUrl) {
    throw new Error("ACCOUNT_RLS_TEST_DATABASE_URL must be set when E2E_DATABASE=1.");
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error("ACCOUNT_RLS_TEST_DATABASE_URL must be a valid PostgreSQL URL.");
  }

  if (!ALLOWED_PROTOCOLS.has(parsed.protocol)) {
    throw new Error("ACCOUNT_RLS_TEST_DATABASE_URL must use a postgres:// or postgresql:// scheme.");
  }

  const host = parsed.hostname.toLowerCase();
  if (!ALLOWED_LOCAL_HOSTS.has(host)) {
    throw new Error("Refusing RLS test against a non-local or unsupported database host.");
  }

  if (parsed.hash) {
    throw new Error("ACCOUNT_RLS_TEST_DATABASE_URL must not contain a URL fragment.");
  }

  if (parsed.search) {
    throw new Error("ACCOUNT_RLS_TEST_DATABASE_URL must not contain query parameters.");
  }

  if (!parsed.pathname.startsWith("/") || parsed.pathname.includes("/", 1)) {
    throw new Error("ACCOUNT_RLS_TEST_DATABASE_URL must specify a single database path segment.");
  }

  const database = parsed.pathname.slice(1);
  if (!database || !DISPOSABLE_DB_NAME_PATTERN.test(database)) {
    throw new Error("Refusing RLS test against an unapproved database name.");
  }

  let port = 5432;
  if (parsed.port) {
    const parsedPort = Number(parsed.port);
    if (!Number.isInteger(parsedPort) || parsedPort < 1 || parsedPort > 65535) {
      throw new Error("ACCOUNT_RLS_TEST_DATABASE_URL must specify a valid TCP port.");
    }
    port = parsedPort;
  }

  if (!parsed.username || !parsed.password) {
    throw new Error("ACCOUNT_RLS_TEST_DATABASE_URL must include an explicit username and password.");
  }

  let username: string;
  let password: string;
  try {
    username = decodeURIComponent(parsed.username);
    password = decodeURIComponent(parsed.password);
  } catch {
    throw new Error("ACCOUNT_RLS_TEST_DATABASE_URL contains invalid credential encoding.");
  }

  if (!username || !password) {
    throw new Error("ACCOUNT_RLS_TEST_DATABASE_URL must include an explicit username and password.");
  }

  if (username.includes("\0") || password.includes("\0")) {
    throw new Error("ACCOUNT_RLS_TEST_DATABASE_URL must not contain NUL bytes in credentials.");
  }

  return {
    host,
    port,
    database,
    username,
    password,
  };
}

export type ConnectedRlsDatabase = {
  db: string;
  addr: string | null;
  disposableBootstrap: boolean;
};

export function assertConnectedRlsTestDatabase(
  connected: ConnectedRlsDatabase | undefined,
  expectedDatabase: string,
) {
  const isDirectLocalSocket =
    connected?.addr === null ||
    (connected?.addr !== undefined && ALLOWED_LOCAL_HOSTS.has(connected.addr));

  if (
    connected?.db !== expectedDatabase ||
    (!isDirectLocalSocket && !connected.disposableBootstrap)
  ) {
    throw new Error("Refusing RLS test against an unexpected connected database.");
  }
}

const isRlsTestConfigured =
  process.env.E2E_DATABASE === "1" ||
  process.env.ACCOUNT_RLS_TEST_DATABASE_URL !== undefined;
const visibilities = ["private", "public", "unlisted"] as const;

async function setIdentity(sql: TransactionSql, userId: string | null) {
  const role = userId ? "authenticated" : "anon";
  await sql`set local role ${sql(role)}`;
  await sql`select set_config('request.jwt.claim.sub', ${userId ?? ""}, true)`;
  const [session] = await sql`
    select current_user as role,
           row_security_active('public.accounts') as accounts_rls,
           row_security_active('public.setups') as setups_rls,
           row_security_active('public.setup_items') as items_rls
  `;
  expect(session).toEqual({ role, accounts_rls: true, setups_rls: true, items_rls: true });
}

describe("RLS test database connection guard", () => {
  it("accepts valid local and CI disposable PostgreSQL configurations", () => {
    expect(
      resolveRlsTestDatabaseTarget({
        E2E_DATABASE: "1",
        ACCOUNT_RLS_TEST_DATABASE_URL: "postgres://fragbasic:ci-only-password@127.0.0.1:5432/fragbasic_test",
      }),
    ).toEqual({
      host: "127.0.0.1",
      port: 5432,
      database: "fragbasic_test",
      username: "fragbasic",
      password: "ci-only-password",
    });

    expect(
      resolveRlsTestDatabaseTarget({
        E2E_DATABASE: "1",
        ACCOUNT_RLS_TEST_DATABASE_URL: "postgresql://postgres:p%40ss@localhost:55432/fragbasic_rls",
      }),
    ).toEqual({
      host: "localhost",
      port: 55432,
      database: "fragbasic_rls",
      username: "postgres",
      password: "p@ss",
    });
  });

  it("rejects missing disposable-test opt-in or missing URL", () => {
    expect(() =>
      resolveRlsTestDatabaseTarget({
        ACCOUNT_RLS_TEST_DATABASE_URL: "postgres://fragbasic:pw@127.0.0.1:5432/fragbasic_test",
      }),
    ).toThrow(/E2E_DATABASE=1/);

    expect(() =>
      resolveRlsTestDatabaseTarget({ E2E_DATABASE: "1" }),
    ).toThrow(/ACCOUNT_RLS_TEST_DATABASE_URL/);
  });

  it("rejects unsafe hosts, IPv6, bad paths, fragments, query params, and malformed URLs/credentials without disclosure", () => {
    const secret = "super-secret-password-123";
    const cases = [
      `postgres://user:${secret}@prod.example.com:5432/fragbasic_test`,
      `postgres://postgres.proj:${secret}@aws-0-ap-south-1.pooler.supabase.com:6543/postgres`,
      `postgres://postgres:${secret}@db.proj.supabase.co:5432/fragbasic_test`,
      `postgres://fragbasic:${secret}@[::1]:5432/fragbasic_test`,
      `postgres://fragbasic:${secret}@127.0.0.1:5432/fragbasic`,
      `postgres://fragbasic:${secret}@127.0.0.1:5432/my_test_prod`,
      `postgres://fragbasic:${secret}@127.0.0.1:5432//fragbasic_test`,
      `postgres://fragbasic:${secret}@127.0.0.1:5432/fragbasic_test/`,
      `postgres://fragbasic:${secret}@127.0.0.1:5432/fragbasic_test/extra`,
      `postgres://fragbasic:${secret}@127.0.0.1:5432/fragbasic_test#fragment`,
      `postgres://fragbasic:${secret}@127.0.0.1:5432/fragbasic_test?sslmode=disable`,
      `postgres://fragbasic:${secret}@127.0.0.1:5432/fragbasic_test?host=/var/run/postgresql`,
      `postgres://fragbasic:${secret}@127.0.0.1:5432/fragbasic_test?dbname=postgres`,
      `postgres://fragbasic:bad%ZZ${secret}@127.0.0.1:5432/fragbasic_test`,
      `postgres://bad%2:pw@127.0.0.1:5432/fragbasic_test`,
      `postgres://127.0.0.1:5432/fragbasic_test`,
      `postgres://fragbasic@127.0.0.1:5432/fragbasic_test`,
      `postgres://fragbasic:@127.0.0.1:5432/fragbasic_test`,
      `postgres://fragbasic%00${secret}:pw@127.0.0.1:5432/fragbasic_test`,
      `postgres://fragbasic:${secret}%00evil@127.0.0.1:5432/fragbasic_test`,
      `not-a-valid-url-${secret}`,
    ];

    for (const candidate of cases) {
      let thrown: unknown;
      try {
        resolveRlsTestDatabaseTarget({
          E2E_DATABASE: "1",
          ACCOUNT_RLS_TEST_DATABASE_URL: candidate,
        });
      } catch (error) {
        thrown = error;
      }
      expect(thrown).toBeInstanceOf(Error);
      const message = (thrown as Error).message;
      expect(message).not.toContain(secret);
      expect(message).not.toContain("prod.example.com");
      expect(message).not.toContain("supabase");
      expect(message).not.toContain("sslmode");
      expect(message).not.toContain("my_test_prod");
    }
  });

  it("verifies connected database identity for both direct loopback and bootstrapped container networks", () => {
    expect(() =>
      assertConnectedRlsTestDatabase(
        { db: "fragbasic_test", addr: "127.0.0.1", disposableBootstrap: false },
        "fragbasic_test",
      ),
    ).not.toThrow();

    expect(() =>
      assertConnectedRlsTestDatabase(
        { db: "fragbasic_test", addr: null, disposableBootstrap: false },
        "fragbasic_test",
      ),
    ).not.toThrow();

    expect(() =>
      assertConnectedRlsTestDatabase(
        { db: "fragbasic_test", addr: "172.18.0.2", disposableBootstrap: true },
        "fragbasic_test",
      ),
    ).not.toThrow();

    for (const candidate of [
      undefined,
      { db: "other_db", addr: "127.0.0.1", disposableBootstrap: true },
      { db: "fragbasic_test", addr: "172.18.0.2", disposableBootstrap: false },
      { db: "fragbasic_test", addr: "10.0.0.5", disposableBootstrap: false },
      { db: "fragbasic_test", addr: "54.1.2.3", disposableBootstrap: false },
    ]) {
      expect(() =>
        assertConnectedRlsTestDatabase(candidate, "fragbasic_test"),
      ).toThrow("Refusing RLS test against an unexpected connected database.");
    }
  });
});

test.skipIf(!isRlsTestConfigured)("account visibility gates setups and items under the Supabase roles", async () => {
  const target = resolveRlsTestDatabaseTarget(process.env);
  const client = postgres({ ...target, max: 1, prepare: false });
  const rollback = new Error("Roll back synthetic account fixtures");

  try {
    const [connected] = await client<ConnectedRlsDatabase[]>`
      select
        current_database() as db,
        host(inet_server_addr()) as addr,
        to_regclass('auth.disposable_test_database') is not null as "disposableBootstrap"
    `;
    assertConnectedRlsTestDatabase(connected, target.database);

    await expect(client.begin(async (sql) => {
      const owner = randomUUID();
      const other = randomUUID();
      const model = `rls-test:${owner}`;
      await sql`insert into auth.users (id) values (${owner}), (${other})`;
      await sql`update public.accounts set visibility = 'public' where id = ${other}`;
      const [otherSetup] = await sql`
        update public.setups set visibility = 'public' where user_id = ${other} returning id
      `;
      await sql`
        insert into public.gear_models (id, category, brand, model, source, position)
        values (${model}, 'mouse', 'Fixture', 'Fixture mouse', '/fixture', 0)
      `;
      await sql`
        update public.setups set name = 'Fixture private' where user_id = ${owner}
      `;
      await sql`
        insert into public.setups (user_id, name, visibility)
        values (${owner}, 'Fixture public', 'public'), (${owner}, 'Fixture unlisted', 'unlisted')
      `;
      const setups = await sql<{ id: string; visibility: typeof visibilities[number] }[]>`
        select id, visibility from public.setups where user_id = ${owner} order by visibility
      `;
      expect(setups.map(({ visibility }) => visibility)).toEqual(visibilities);
      await sql`
        insert into public.setup_items (setup_id, gear_model_id, position)
        select id, ${model}, 'mouse' from public.setups where user_id = ${owner}
      `;

      for (const profileVisibility of ["private", "public", "private", "public"] as const) {
        await setIdentity(sql, owner);
        const changed = await sql`
          update public.accounts set visibility = ${profileVisibility} where id = ${owner} returning id
        `;
        expect(changed.count).toBe(1);

        for (const viewer of [owner, null, other]) {
          await setIdentity(sql, viewer);
          const label = `${profileVisibility} account, ${viewer === owner ? "owner" : viewer ? "other user" : "anonymous"}`;
          const expected = viewer === owner ? setups : setups.filter(({ visibility }) =>
            profileVisibility === "public" && visibility === "public");
          const profiles = await sql`select id from public.accounts where id = ${owner}`;
          expect(profiles.count, label).toBe(viewer === owner || profileVisibility === "public" ? 1 : 0);
          const visibleSetups = await sql`
            select id, visibility from public.setups where user_id = ${owner} order by visibility
          `;
          expect([...visibleSetups], label).toEqual([...expected]);
          const items = await sql`
            select setup_id from public.setup_items where gear_model_id = ${model} order by setup_id
          `;
          expect(items.map(({ setup_id }) => setup_id), label).toEqual(expected.map(({ id }) => id).sort());
          expect((await sql`select id from public.gear_models where id = ${model}`).count).toBe(1);
        }
      }

      const published = setups.find(({ visibility }) => visibility === "public")!;
      expect((await sql`update public.accounts set bio = 'Other user' where id = ${owner}`).count).toBe(0);
      expect((await sql`update public.setups set name = 'Other user' where id = ${published.id}`).count).toBe(0);
      expect((await sql`delete from public.setups where id = ${published.id}`).count).toBe(0);
      expect((await sql`update public.setup_items set notes = 'Other user' where setup_id = ${published.id}`).count).toBe(0);
      expect((await sql`delete from public.setup_items where setup_id = ${published.id}`).count).toBe(0);
      await expect(sql.savepoint((savepoint) => savepoint`
        insert into public.setups (user_id, name) values (${owner}, 'Other user')
      `)).rejects.toMatchObject({ code: "42501" });
      await expect(sql.savepoint((savepoint) => savepoint`
        insert into public.setup_items (setup_id, gear_model_id, position)
        values (${published.id}, ${model}, 'mouse')
      `)).rejects.toMatchObject({ code: "42501" });

      await setIdentity(sql, owner);
      const [{ id }] = await sql`
        insert into public.setups (user_id, name) values (${owner}, 'Owner mutation') returning id
      `;
      expect((await sql`update public.setups set visibility = 'unlisted' where id = ${id}`).count).toBe(1);
      await expect(sql.savepoint((savepoint) => savepoint`
        update public.setups set user_id = ${other} where id = ${id}
      `)).rejects.toMatchObject({ code: "42501" });
      expect((await sql`
        insert into public.setup_items (setup_id, gear_model_id, position) values (${id}, ${model}, 'mouse')
      `).count).toBe(1);
      await expect(sql.savepoint((savepoint) => savepoint`
        update public.setup_items set setup_id = ${otherSetup.id}
        where setup_id = ${id}
      `)).rejects.toMatchObject({ code: "42501" });
      expect((await sql`update public.setup_items set notes = 'Owner edit' where setup_id = ${id}`).count).toBe(1);
      expect((await sql`delete from public.setup_items where setup_id = ${id}`).count).toBe(1);
      expect((await sql`delete from public.setups where id = ${id}`).count).toBe(1);
      throw rollback;
    })).rejects.toBe(rollback);
  } finally {
    await client.end();
  }
});
