import { readFile } from "node:fs/promises";
import path from "node:path";
import { sql } from "drizzle-orm";

import { db, withCatalogTransaction } from "../src/db";
import {
  assertConnectedDisposableDatabase,
  resolveDisposableDatabaseTarget,
} from "../src/db/disposable-test-db";
import { mouseSkates } from "../src/db/schema";
import {
  planMouseSkateImport,
  validateMouseSkateManifest,
} from "../src/server/accessories/importer";

const MANIFEST_PATH = "scripts/data/fragbasic-mouse-skates-research-v0.1.json";

/**
 * Disposable local preview seed ONLY.
 *
 * Loads the 61-product research manifest through the validated importer plan
 * and inserts locally published copies into a disposable local PostgreSQL
 * database (`E2E_DATABASE=1`, loopback host, approved `fragbasic_*_{test,e2e,rls}`
 * DB name, and `auth.disposable_test_database` marker).
 *
 * Does NOT modify the manifest file, production data, or public draft-isolation rules.
 */
async function seedPreview() {
  const target = resolveDisposableDatabaseTarget(process.env, {
    urlEnvVar: "DATABASE_URL",
    testLabel: "Mouse skate local preview seed",
  });

  const resolvedPath = path.resolve(MANIFEST_PATH);
  const raw = JSON.parse(await readFile(resolvedPath, "utf8")) as unknown;
  const validation = validateMouseSkateManifest(raw);

  if (!validation.ok || !validation.manifest) {
    throw new Error(
      `Manifest validation failed: ${[
        ...validation.schemaErrors,
        ...validation.conflicts.map((c) => `${c.slug}: ${c.message}`),
      ].join("; ")}`,
    );
  }

  const plan = planMouseSkateImport(validation.manifest, [], {
    allowMissingExisting: true,
  });

  if (!plan.ok) {
    throw new Error(
      `Manifest plan has conflicts: ${plan.conflicts.map((c) => `${c.slug}: ${c.message}`).join("; ")}`,
    );
  }

  let seededCount = 0;

  await withCatalogTransaction(async () => {
    const connectedResult = await db.execute<{
      db: string | null;
      addr: string | null;
      disposableMarker: boolean | null;
    }>(sql`
      select
        current_database() as db,
        host(inet_server_addr()) as addr,
        to_regclass('auth.disposable_test_database') is not null as "disposableMarker"
    `);
    const connected = Array.isArray(connectedResult)
      ? connectedResult[0]
      : undefined;
    assertConnectedDisposableDatabase(
      connected,
      target.database,
      "Mouse skate local preview seed",
    );

    for (const action of plan.actions) {
      if (action.action !== "insert") continue;

      await db
        .insert(mouseSkates)
        .values({
          id: action.id,
          slug: action.slug,
          brand: action.brand,
          name: action.name,
          status: "published",
          data: action.data,
        })
        .onConflictDoUpdate({
          target: mouseSkates.id,
          set: {
            slug: action.slug,
            brand: action.brand,
            name: action.name,
            status: "published",
            data: action.data,
            updatedAt: new Date(),
          },
        });

      seededCount += 1;
    }
  });

  console.log(
    `Seeded ${seededCount} locally published mouse skate preview records into disposable DB "${target.database}".`,
  );
}

seedPreview()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
