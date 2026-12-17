export const ALLOWED_LOCAL_HOSTS = new Set(["127.0.0.1", "localhost"]);
const ALLOWED_PROTOCOLS = new Set(["postgres:", "postgresql:"]);
const DISPOSABLE_DB_NAME_PATTERN = /^fragbasic(?:_[a-z0-9]+)*_(?:test|e2e|rls)$/;

export type DisposableDatabaseTarget = {
  host: string;
  port: number;
  database: string;
  username: string;
  password: string;
};

export function resolveDisposableDatabaseTarget(
  env: Record<string, string | undefined>,
  {
    urlEnvVar = "DATABASE_URL",
    testLabel = "Database",
  }: {
    urlEnvVar?: string;
    testLabel?: string;
  } = {},
): DisposableDatabaseTarget {
  if (env.E2E_DATABASE !== "1") {
    throw new Error(`${testLabel} test requires E2E_DATABASE=1 to target a disposable database.`);
  }

  const rawUrl = env[urlEnvVar]?.trim();
  if (!rawUrl) {
    throw new Error(`${urlEnvVar} must be set when E2E_DATABASE=1.`);
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error(`${urlEnvVar} must be a valid PostgreSQL URL.`);
  }

  if (!ALLOWED_PROTOCOLS.has(parsed.protocol)) {
    throw new Error(`${urlEnvVar} must use a postgres:// or postgresql:// scheme.`);
  }

  const host = parsed.hostname.toLowerCase();
  if (!ALLOWED_LOCAL_HOSTS.has(host)) {
    throw new Error(`Refusing ${testLabel} test against a non-local or unsupported database host.`);
  }

  if (parsed.hash) {
    throw new Error(`${urlEnvVar} must not contain a URL fragment.`);
  }

  if (parsed.search) {
    throw new Error(`${urlEnvVar} must not contain query parameters.`);
  }

  if (!parsed.pathname.startsWith("/") || parsed.pathname.includes("/", 1)) {
    throw new Error(`${urlEnvVar} must specify a single database path segment.`);
  }

  const database = parsed.pathname.slice(1);
  if (!database || !DISPOSABLE_DB_NAME_PATTERN.test(database)) {
    throw new Error(`Refusing ${testLabel} test against an unapproved database name.`);
  }

  let port = 5432;
  if (parsed.port) {
    const parsedPort = Number(parsed.port);
    if (!Number.isInteger(parsedPort) || parsedPort < 1 || parsedPort > 65535) {
      throw new Error(`${urlEnvVar} must specify a valid TCP port.`);
    }
    port = parsedPort;
  }

  if (!parsed.username || !parsed.password) {
    throw new Error(`${urlEnvVar} must include an explicit username and password.`);
  }

  let username: string;
  let password: string;
  try {
    username = decodeURIComponent(parsed.username);
    password = decodeURIComponent(parsed.password);
  } catch {
    throw new Error(`${urlEnvVar} contains invalid credential encoding.`);
  }

  if (!username || !password) {
    throw new Error(`${urlEnvVar} must include an explicit username and password.`);
  }

  if (username.includes("\0") || password.includes("\0")) {
    throw new Error(`${urlEnvVar} must not contain NUL bytes in credentials.`);
  }

  return {
    host,
    port,
    database,
    username,
    password,
  };
}

export type ConnectedDisposableDatabase = {
  db?: string | null;
  addr?: string | null;
  disposableMarker?: boolean | null;
};

export function assertConnectedDisposableDatabase(
  connected: ConnectedDisposableDatabase | undefined,
  expectedDatabase: string,
  testLabel = "Database",
) {
  const isDirectLocalSocket =
    connected?.addr === null ||
    (typeof connected?.addr === "string" && ALLOWED_LOCAL_HOSTS.has(connected.addr));

  if (
    connected?.db !== expectedDatabase ||
    (!isDirectLocalSocket && connected?.disposableMarker !== true)
  ) {
    throw new Error(`Refusing ${testLabel} test against an unexpected connected database.`);
  }
}
