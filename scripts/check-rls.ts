import postgres from "postgres";

const CATALOG_TABLES = [
  "affiliate_offers",
  "affiliate_store_settings",
  "best_pages",
  "comparisons",
  "glasspads",
  "guides",
  "iems",
  "mouse_skates",
  "mousepads",
  "outbound_clicks",
] as const;

const ACCOUNT_TABLES = [
  "accounts",
  "gear_models",
  "setup_items",
  "setups",
] as const;

const EXPECTED_ACCOUNT_POLICIES: Record<
  (typeof ACCOUNT_TABLES)[number],
  readonly string[]
> = {
  accounts: ["accounts_select_visible", "accounts_update_own"],
  gear_models: ["gear_models_read"],
  setup_items: [
    "setup_items_delete_own",
    "setup_items_insert_own",
    "setup_items_select_visible",
    "setup_items_update_own",
  ],
  setups: [
    "setups_delete_own",
    "setups_insert_own",
    "setups_select_visible",
    "setups_update_own",
  ],
};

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
  Record<(typeof ACCOUNT_TABLES)[number], readonly string[]>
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

async function main() {
  if (process.argv.includes("--help") || process.argv.includes("-h")) {
    console.log(`Usage: npm run db:check:rls -- [--json]

Read-only audit that verifies Row Level Security is enabled on every table in
schema public, catalog tables expose zero client privileges or policies, account
tables retain minimal grants and RLS policies, and the signup trigger function
is locked down. Exits non-zero when any violation is found.`);
    return;
  }

  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    console.error("DATABASE_URL is not configured.");
    process.exit(1);
  }

  const sql = postgres(url, { max: 1, prepare: false });
  const failures: string[] = [];

  try {
    const publicTables = await sql<
      { relname: string; relrowsecurity: boolean }[]
    >`
      select c.relname, c.relrowsecurity
      from pg_class c
      join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public'
        and c.relkind in ('r', 'p')
      order by c.relname
    `;

    for (const row of publicTables) {
      if (!row.relrowsecurity) {
        failures.push(`RLS is disabled on public.${row.relname}`);
      }
    }

    const foundNames = new Set(publicTables.map((row) => row.relname));
    for (const expected of [...CATALOG_TABLES, ...ACCOUNT_TABLES]) {
      if (!foundNames.has(expected)) {
        failures.push(`Expected table public.${expected} does not exist`);
      }
    }

    const policies = await sql<{ tablename: string; policyname: string }[]>`
      select tablename, policyname
      from pg_policies
      where schemaname = 'public'
      order by tablename, policyname
    `;
    const policiesByTable = new Map<string, string[]>();
    for (const row of policies) {
      const list = policiesByTable.get(row.tablename) ?? [];
      list.push(row.policyname);
      policiesByTable.set(row.tablename, list);
    }

    for (const table of CATALOG_TABLES) {
      const existing = policiesByTable.get(table) ?? [];
      if (existing.length > 0) {
        failures.push(
          `Catalog table public.${table} should have no client policies (found: ${existing.join(", ")})`,
        );
      }
      for (const role of ["public", "anon", "authenticated"] as const) {
        for (const priv of TABLE_PRIVILEGES) {
          const [{ allowed }] = await sql<{ allowed: boolean }[]>`
            select has_table_privilege(${role}, ${`public.${table}`}, ${priv}) as allowed
          `;
          if (allowed) {
            failures.push(
              `Role ${role} should not have ${priv} on catalog table public.${table}`,
            );
          }
        }
      }
    }

    for (const table of ACCOUNT_TABLES) {
      const actual = [...(policiesByTable.get(table) ?? [])].sort();
      const expected = [...EXPECTED_ACCOUNT_POLICIES[table]].sort();
      if (actual.join(",") !== expected.join(",")) {
        failures.push(
          `Account table public.${table} policies mismatch (expected: ${expected.join(", ")}; found: ${actual.join(", ") || "none"})`,
        );
      }
    }

    for (const [role, tables] of Object.entries(EXPECTED_ACCOUNT_PRIVS)) {
      for (const [table, allowedPrivs] of Object.entries(tables)) {
        for (const priv of TABLE_PRIVILEGES) {
          const [{ allowed }] = await sql<{ allowed: boolean }[]>`
            select has_table_privilege(${role}, ${`public.${table}`}, ${priv}) as allowed
          `;
          if (allowed !== allowedPrivs.includes(priv)) {
            failures.push(
              `Role ${role} ${priv} on public.${table} is ${allowed ? "granted" : "missing"} (expected ${allowedPrivs.includes(priv) ? "granted" : "revoked"})`,
            );
          }
        }
      }
    }

    const [fnMeta] = await sql<
      {
        prosecdef: boolean;
        proconfig: string[] | null;
        anonExec: boolean;
        authExec: boolean;
        publicExec: boolean;
      }[]
    >`
      select
        p.prosecdef,
        p.proconfig,
        has_function_privilege('anon', 'public.create_account_for_auth_user()', 'EXECUTE') as "anonExec",
        has_function_privilege('authenticated', 'public.create_account_for_auth_user()', 'EXECUTE') as "authExec",
        has_function_privilege('public', 'public.create_account_for_auth_user()', 'EXECUTE') as "publicExec"
      from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'public'
        and p.proname = 'create_account_for_auth_user'
    `;

    if (!fnMeta) {
      failures.push("Function public.create_account_for_auth_user() not found");
    } else {
      if (!fnMeta.prosecdef) {
        failures.push(
          "public.create_account_for_auth_user() must be SECURITY DEFINER",
        );
      }
      if (!fnMeta.proconfig?.includes('search_path=""')) {
        failures.push(
          'public.create_account_for_auth_user() must pin search_path=""',
        );
      }
      if (fnMeta.publicExec || fnMeta.anonExec || fnMeta.authExec) {
        failures.push(
          "public.create_account_for_auth_user() must not be executable by PUBLIC, anon, or authenticated",
        );
      }
    }

    const report = {
      ok: failures.length === 0,
      checkedAt: new Date().toISOString(),
      tablesChecked: publicTables.length,
      rlsEnabledCount: publicTables.filter((t) => t.relrowsecurity).length,
      failures,
    };

    if (process.argv.includes("--json")) {
      console.log(JSON.stringify(report, null, 2));
    } else {
      console.log(
        `RLS security audit: ${report.rlsEnabledCount}/${report.tablesChecked} public tables have RLS enabled.`,
      );
      if (failures.length > 0) {
        console.error("\nFailures:");
        for (const failure of failures) {
          console.error(`  - ${failure}`);
        }
      } else {
        console.log("All RLS, policy, grant, and trigger function checks passed.");
      }
    }

    process.exit(report.ok ? 0 : 1);
  } finally {
    await sql.end();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
