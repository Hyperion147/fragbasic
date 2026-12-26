import { readFile } from "node:fs/promises";
import path from "node:path";

import {
  REGIONAL_AFFILIATE_MANIFEST_PATH,
  validateRegionalAffiliateManifest,
} from "../src/server/affiliates/regional-seed";

type Mode = "validate" | "dry-run" | "apply";

function parseArgs(argv: readonly string[]) {
  let mode: Mode = "validate";
  let manifestPath = REGIONAL_AFFILIATE_MANIFEST_PATH;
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
  console.log(`Usage: tsx scripts/seed-regional-affiliates.ts [--validate | --dry-run | --apply]

Idempotent seed for US/UK/EU/CA/GLOBAL affiliate store settings and offers.

Modes:
  --validate   Offline Zod validation (no DB). Default.
  --dry-run    Read-only preview against DATABASE_URL.
  --apply      Upsert regional store settings and published-product offers.

India (IN) offers and India store tags are left unchanged. Existing affiliate
param values and coupons are preserved. Writes skip cleanly when affiliate
tables have not been migrated yet (Postgres 42P01 / missing relation).`);
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    printHelp();
    return;
  }

  const resolvedPath = path.resolve(options.manifestPath);
  const raw = JSON.parse(await readFile(resolvedPath, "utf8")) as unknown;
  const validation = validateRegionalAffiliateManifest(raw);
  if (!validation.ok || !validation.manifest) {
    console.error("Regional affiliate manifest validation failed:");
    for (const error of validation.errors) console.error(`  - ${error}`);
    process.exit(1);
  }

  console.log(
    `Regional affiliate manifest OK: ${validation.manifest.storeSettings.length} stores, ${validation.manifest.affiliateOffers.length} offers.`,
  );
  if (options.mode === "validate") return;

  const { applyRegionalAffiliateSeed, planRegionalAffiliateSeed } = await import(
    "../src/server/affiliates/regional-seed-db"
  );
  const plan =
    options.mode === "apply"
      ? await applyRegionalAffiliateSeed(validation.manifest)
      : await planRegionalAffiliateSeed(validation.manifest);

  console.log(
    `${options.mode === "apply" ? "Applied" : "Dry run"}: store inserts=${plan.storeInserts}, store updates=${plan.storeUpdates}, offer inserts=${plan.offerInserts}, offer updates=${plan.offerUpdates}, skipped missing=${plan.skippedMissingProduct.length}, skipped unpublished=${plan.skippedUnpublished.length}${plan.skippedMissingTable ? ", affiliate tables missing (42P01)" : ""}`,
  );
  if (plan.skippedMissingProduct.length) {
    console.log(`Missing products: ${plan.skippedMissingProduct.join(", ")}`);
  }
  process.exit(0);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
