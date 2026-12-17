import { sql } from "drizzle-orm";

import { db, withCatalogTransaction } from "@/db";
import {
  assertConnectedDisposableDatabase,
  resolveDisposableDatabaseTarget,
} from "@/db/disposable-test-db";
import type { MouseSkateResearchManifest } from "@/schemas/mouse-skate-manifest";
import * as repo from "@/server/accessories/repo";
import {
  planMouseSkateImport,
  type ExistingMouseSkateRecord,
  type ImportPlan,
  type ImportPlanOptions,
} from "@/server/accessories/importer";

export type ApplyMouseSkateImportResult = {
  applied: boolean;
  plan: ImportPlan;
  insertedIds: string[];
  updatedIds: string[];
};

async function loadExistingRows(): Promise<ExistingMouseSkateRecord[]> {
  const rows = await repo.listMouseSkates();
  return rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    brand: row.brand,
    name: row.name,
    status: row.status,
    data: row.data as Record<string, unknown>,
  }));
}

/**
 * Read-only database-backed dry run. Does not mutate any rows.
 */
export async function runMouseSkateImportDryRun(
  manifest: MouseSkateResearchManifest,
  options: ImportPlanOptions = {},
): Promise<ImportPlan> {
  const existingRows = await loadExistingRows();
  return planMouseSkateImport(manifest, existingRows, options);
}

/**
 * Applies a validated research manifest inside the serialized catalog
 * transaction (`withCatalogTransaction`). Any database failure or conflict
 * rolls back the entire import atomically.
 *
 * Refuses to execute unless the target environment passes the disposable local
 * PostgreSQL safety guard (`E2E_DATABASE=1`, loopback host, approved DB name).
 */
export async function applyMouseSkateImport(
  manifest: MouseSkateResearchManifest,
  options: ImportPlanOptions & {
    env?: Record<string, string | undefined>;
    /** Optional hook invoked inside the transaction after writes (for rollback tests). */
    onBeforeCommit?: () => Promise<void>;
  } = {},
): Promise<ApplyMouseSkateImportResult> {
  const env = options.env ?? process.env;
  const target = resolveDisposableDatabaseTarget(env, {
    urlEnvVar: "DATABASE_URL",
    testLabel: "Mouse skate import",
  });

  return withCatalogTransaction(async () => {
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
      "Mouse skate import",
    );

    const existingRows = await loadExistingRows();
    const plan = planMouseSkateImport(manifest, existingRows, options);

    if (!plan.ok) {
      return {
        applied: false,
        plan,
        insertedIds: [],
        updatedIds: [],
      };
    }

    const insertedIds: string[] = [];
    const updatedIds: string[] = [];

    for (const action of plan.actions) {
      if (action.action === "insert") {
        await repo.insertMouseSkate({
          id: action.id,
          slug: action.slug,
          brand: action.brand,
          name: action.name,
          status: action.status,
          data: action.data,
        });
        insertedIds.push(action.id);
      } else if (action.action === "update") {
        const updated = await repo.updateMouseSkate(action.id, {
          slug: action.slug,
          brand: action.brand,
          name: action.name,
          status: action.status,
          data: action.data,
        });
        if (!updated) {
          throw new Error(`Expected row "${action.id}" vanished during update.`);
        }
        updatedIds.push(action.id);
      }
    }

    if (options.onBeforeCommit) {
      await options.onBeforeCommit();
    }

    return {
      applied: true,
      plan,
      insertedIds,
      updatedIds,
    };
  });
}
