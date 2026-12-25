import { readFile } from "node:fs/promises";
import path from "node:path";

import {
  INDIA_GLASSPAD_MANIFEST_PATH,
  validateIndiaGlasspadManifest,
} from "../src/server/glasspads/india-seed";

type Mode = "validate" | "dry-run" | "apply";

function parseArgs(argv: readonly string[]) {
  let mode: Mode = "validate";
  let manifestPath = INDIA_GLASSPAD_MANIFEST_PATH;
  let help = false;

  for (const arg of argv) {
    if (arg === "--help" || arg === "-h") help = true;
    else if (arg === "--validate") mode = "validate";
    else if (arg === "--dry-run") mode = "dry-run";
    else if (arg === "--apply") mode = "apply";
    else if (arg.startsWith("--manifest=")) {
      const value = arg.slice("--manifest=".length).trim();
      if (!value) throw new Error("--manifest requires a file path.");
      manifestPath = value;
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }

  return { mode, manifestPath, help };
}

function printHelp() {
  console.log(`Usage: tsx scripts/seed-india-glasspads.ts [--validate | --dry-run | --apply]

Idempotent seed for the 25 Dec 2026 India glasspad research batch.

Modes:
  --validate   Offline Zod validation (no DB). Default.
  --dry-run    Read-only preview against DATABASE_URL.
  --apply      Insert or refresh draft glasspads, patch existing NOD India
               availability, and upsert India affiliate offers.

New glasspads stay drafts with /product-placeholder.svg until CMS review.
Published rows with the same slug are left unchanged. Affiliate writes skip
cleanly when affiliate_offers has not been migrated yet (Postgres 42P01).`);
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    printHelp();
    return;
  }

  const resolvedPath = path.resolve(options.manifestPath);
  const raw = JSON.parse(await readFile(resolvedPath, "utf8")) as unknown;
  const validation = validateIndiaGlasspadManifest(raw);
  if (!validation.ok || !validation.manifest) {
    console.error("India glasspad manifest validation failed:");
    for (const error of validation.errors) console.error(`  - ${error}`);
    process.exit(1);
  }

  console.log(
    `India glasspad manifest OK: ${validation.manifest.glasspads.length} drafts, ${validation.manifest.affiliateOffers.length} affiliate offers.`,
  );
  if (options.mode === "validate") return;

  const { applyIndiaGlasspadSeed, planIndiaGlasspadSeed } = await import(
    "../src/server/glasspads/india-seed-db"
  );
  const plan =
    options.mode === "apply"
      ? await applyIndiaGlasspadSeed(validation.manifest)
      : await planIndiaGlasspadSeed(validation.manifest);

  console.log(
    `${options.mode === "apply" ? "Applied" : "Dry run"}: inserts=${plan.inserts.length}, draft updates=${plan.updates.length}, skipped published=${plan.skippedPublished.length}, existing patches=${plan.existingPatches.length}, missing existing=${plan.missingExisting.length}, affiliate inserts=${plan.affiliateInserts}, affiliate updates=${plan.affiliateUpdates}${plan.affiliateSkippedMissingTable ? ", affiliate table missing (42P01)" : ""}`,
  );
  if (plan.inserts.length) console.log(`Inserts: ${plan.inserts.join(", ")}`);
  if (plan.existingPatches.length) {
    console.log(`Existing India availability patches: ${plan.existingPatches.join(", ")}`);
  }
  process.exit(0);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
