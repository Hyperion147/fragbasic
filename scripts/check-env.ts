import { loadEnvConfig } from "@next/env";
import {
  validateEnvironment,
  type EnvValidationMode,
} from "../src/server/env-validation";

const VALID_MODES = new Set<EnvValidationMode>([
  "local",
  "ci",
  "preview",
  "production",
]);

function parseArgs(argv: readonly string[]) {
  let deploymentGate = false;
  let explicitMode: EnvValidationMode | undefined;

  for (const arg of argv) {
    if (arg === "--deployment-gate") {
      deploymentGate = true;
      continue;
    }

    if (arg.startsWith("--mode=")) {
      const value = arg.slice("--mode=".length).trim() as EnvValidationMode;
      if (!VALID_MODES.has(value)) {
        throw new Error(
          `Invalid --mode value "${value}". Expected one of: local, ci, preview, production.`,
        );
      }
      explicitMode = value;
      continue;
    }

    throw new Error(`Unknown argument: ${arg}`);
  }

  return { deploymentGate, explicitMode };
}

const { deploymentGate, explicitMode } = parseArgs(process.argv.slice(2));

if (deploymentGate) {
  const shouldEnforce =
    process.env.VERCEL_ENV === "production" ||
    process.env.VERCEL_ENV === "preview" ||
    process.env.FRAGBASIC_DEPLOY_ENV_CHECK === "1";

  if (!shouldEnforce) {
    console.log(
      "Deployment environment gate skipped (local or disposable CI build).",
    );
    process.exit(0);
  }
}

// Use the same parsing and precedence rules as Next, including $ expansion,
// outside hosted CI/Vercel builds where env vars come directly from the platform.
if (process.env.VERCEL !== "1" && process.env.CI !== "true") {
  loadEnvConfig(process.cwd(), process.env.NODE_ENV === "development");
}

const effectiveMode =
  explicitMode ??
  (deploymentGate && process.env.FRAGBASIC_DEPLOY_ENV_CHECK === "1" && !process.env.VERCEL_ENV
    ? "production"
    : undefined);

// The checker reports status only, never connection strings or credential parts.
const report = validateEnvironment(process.env, effectiveMode);

console.log(`Environment validation mode: ${report.mode}`);
for (const entry of report.checks) {
  const suffix = entry.detail ? ` (${entry.detail})` : "";
  console.log(`${entry.status}: ${entry.label}${suffix}`);
}

console.log(
  report.errors
    ? `${report.errors} configuration check(s) failed.`
    : "Environment checks passed. No credential values were printed.",
);
process.exitCode = report.errors ? 1 : 0;
