import { readFile } from "node:fs/promises";
import path from "node:path";

import {
  validateMouseSkateManifest,
  type ImportPlan,
  type ManifestValidationResult,
} from "@/server/accessories/importer";

const DEFAULT_MANIFEST_PATH =
  "scripts/data/fragbasic-mouse-skates-research-v0.1.json";

type Mode = "validate" | "dry-run" | "apply";

type CliOptions = {
  mode: Mode;
  manifestPath: string;
  allowMissingExisting: boolean;
  json: boolean;
  help: boolean;
};

function parseArgs(argv: readonly string[]): CliOptions {
  let mode: Mode = "validate";
  let manifestPath = DEFAULT_MANIFEST_PATH;
  let allowMissingExisting = false;
  let json = false;
  let help = false;

  for (const arg of argv) {
    if (arg === "--help" || arg === "-h") {
      help = true;
    } else if (arg === "--validate") {
      mode = "validate";
    } else if (arg === "--dry-run") {
      mode = "dry-run";
    } else if (arg === "--apply") {
      mode = "apply";
    } else if (arg === "--allow-missing-existing") {
      allowMissingExisting = true;
    } else if (arg === "--json") {
      json = true;
    } else if (arg.startsWith("--manifest=")) {
      const value = arg.slice("--manifest=".length).trim();
      if (!value) throw new Error("--manifest requires a file path.");
      manifestPath = value;
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }

  return { mode, manifestPath, allowMissingExisting, json, help };
}

function printHelp() {
  console.log(`Usage: tsx scripts/import-mouse-skates.ts [--validate | --dry-run | --apply] [options]

Modes:
  --validate                 Offline Zod validation and conflict/ambiguity analysis (no DB).
  --dry-run                  Database-backed read-only preview of inserts, updates, skips, conflicts.
  --apply                    Apply import inside a serialized catalog transaction (disposable local DB only;
                             requires E2E_DATABASE=1, loopback host, and fragbasic_*_{test,e2e,rls} DB).

Options:
  --manifest=<path>          Manifest JSON path (default: ${DEFAULT_MANIFEST_PATH})
  --allow-missing-existing   Insert missing existingSlug entries as drafts (for empty disposable DB bootstrap)
  --json                     Print machine-readable JSON output
  -h, --help                 Show this help text`);
}

function printValidationReport(result: ManifestValidationResult, manifestPath: string) {
  console.log(`Mouse skate manifest validation: ${manifestPath}`);
  if (result.schemaErrors.length > 0) {
    console.error("\nSchema errors:");
    for (const error of result.schemaErrors) {
      console.error(`  - ${error}`);
    }
    return;
  }

  console.log(
    `\nRecords: ${result.stats.totalRecords} total (${result.stats.existingTargets} existing targets, ${result.stats.proposedNew} proposed new, ${result.stats.brands} brands)`,
  );
  console.log(
    `Research diagnostics: ${result.stats.unknownMaterial} unknown material, ${result.stats.unknownShape} unknown shape, ${result.stats.ambiguousVariants} ambiguous/incomplete variants, ${result.stats.identityDisambiguation} identity notes, ${result.stats.unverifiedImages} unverified images, ${result.stats.indiaRetailerLinks} India retailer links`,
  );

  if (result.conflicts.length > 0) {
    console.error(`\nBlocking conflicts (${result.conflicts.length}):`);
    for (const conflict of result.conflicts) {
      console.error(`  [${conflict.code}] ${conflict.slug}: ${conflict.message}`);
    }
  } else {
    console.log("\nBlocking conflicts: 0");
  }

  const nonImageWarnings = result.warnings.filter((w) => w.code !== "unverified-image");
  console.log(
    `Warnings: ${result.warnings.length} total (${nonImageWarnings.length} research/variant/identity warnings, ${result.stats.unverifiedImages} unverified image warnings)`,
  );
  for (const warning of nonImageWarnings) {
    const slug = warning.slug ? ` [${warning.slug}]` : "";
    console.log(`  - (${warning.code})${slug}: ${warning.message}`);
  }
}

function printPlanReport(plan: ImportPlan, mode: "dry-run" | "apply", applied = false) {
  const header =
    mode === "apply"
      ? applied
        ? "Mouse skate import APPLIED (transactional)"
        : "Mouse skate import ABORTED (conflicts detected, zero rows modified)"
      : "Mouse skate import DRY RUN (read-only)";
  console.log(`${header}`);
  console.log(`Format: ${plan.format} (researched ${plan.researchedAt})`);
  console.log(
    `Counts: total=${plan.counts.total}, inserts=${plan.counts.inserts}, updates=${plan.counts.updates}, skips=${plan.counts.skips}, conflicts=${plan.counts.conflicts}, warnings=${plan.counts.warnings}`,
  );

  const updates = plan.actions.filter((a) => a.action === "update");
  if (updates.length > 0) {
    console.log(`\nUpdates (${updates.length}):`);
    for (const action of updates) {
      console.log(
        `  ~ ${action.slug} (id=${action.id}, status=${action.status}): ${action.changes.join(", ")}`,
      );
    }
  }

  const inserts = plan.actions.filter((a) => a.action === "insert");
  if (inserts.length > 0) {
    console.log(`\nInserts (${inserts.length}, all status=draft):`);
    for (const action of inserts) {
      console.log(`  + ${action.slug} (${action.brand} ${action.name})`);
    }
  }

  const skips = plan.actions.filter((a) => a.action === "skip");
  if (skips.length > 0) {
    console.log(`\nSkips (${skips.length}): already up to date`);
  }

  if (plan.conflicts.length > 0) {
    console.error(`\nConflicts (${plan.conflicts.length}):`);
    for (const conflict of plan.conflicts) {
      console.error(`  ! [${conflict.code}] ${conflict.slug}: ${conflict.message}`);
    }
  }
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    printHelp();
    return;
  }

  const resolvedPath = path.resolve(options.manifestPath);
  const rawText = await readFile(resolvedPath, "utf8");
  const rawJson: unknown = JSON.parse(rawText);

  const validation = validateMouseSkateManifest(rawJson);

  if (options.mode === "validate") {
    if (options.json) {
      console.log(
        JSON.stringify(
          {
            ok: validation.ok,
            manifestPath: resolvedPath,
            stats: validation.stats,
            schemaErrors: validation.schemaErrors,
            conflicts: validation.conflicts,
            warnings: validation.warnings,
          },
          null,
          2,
        ),
      );
    } else {
      printValidationReport(validation, resolvedPath);
    }
    process.exit(validation.ok ? 0 : 1);
  }

  if (!validation.manifest) {
    if (options.json) {
      console.log(JSON.stringify(validation, null, 2));
    } else {
      printValidationReport(validation, resolvedPath);
    }
    process.exit(1);
  }

  // Dynamically import DB module only for DB-backed modes so offline validation
  // never requires DATABASE_URL.
  const { applyMouseSkateImport, runMouseSkateImportDryRun } = await import(
    "@/server/accessories/importer-db"
  );

  if (options.mode === "dry-run") {
    const plan = await runMouseSkateImportDryRun(validation.manifest, {
      allowMissingExisting: options.allowMissingExisting,
    });
    if (options.json) {
      console.log(JSON.stringify(plan, null, 2));
    } else {
      printPlanReport(plan, "dry-run");
    }
    process.exit(plan.ok ? 0 : 1);
  }

  const result = await applyMouseSkateImport(validation.manifest, {
    allowMissingExisting: options.allowMissingExisting,
  });

  if (options.json) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    printPlanReport(result.plan, "apply", result.applied);
  }

  process.exit(result.applied ? 0 : 1);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
