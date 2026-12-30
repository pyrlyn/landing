// Typed, build-time validated environment config (production | test | local).
// Selected via PYRLYN_ENV (defaults to "local"). Individual fields may also be overridden via
// SITE_URL, SUBSCRIBE_ENDPOINT, and TURNSTILE_SITE_KEY.
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

export type PyrlynEnv = "local" | "test" | "production";

export interface EnvConfigEntry {
  siteUrl: string;
  subscribeEndpoint: string;
  turnstileSiteKey: string;
}

export interface ResolvedEnvConfig extends EnvConfigEntry {
  envName: PyrlynEnv;
  newsletterEnabled: boolean;
}

export type EnvironmentsMap = Record<PyrlynEnv, EnvConfigEntry>;

const VALID_ENVS: readonly PyrlynEnv[] = ["local", "test", "production"];
const HTTP_URL = /^https?:\/\/\S+$/;
export const PRODUCTION_SUBSCRIBE_ENDPOINT = "https://subscriptions.pyrlyn.dev/v1/subscriptions";
const LOCAL_TEST_KEY = "1x00000000000000000000AA";
const PRODUCTION_PUBLIC_KEY = /^0x[A-Za-z0-9_-]{16,126}$/;

function defaultConfigPath(): string {
  const cwdPath = resolve(process.cwd(), "config/environments.json");
  if (existsSync(cwdPath)) return cwdPath;
  return fileURLToPath(new URL("../../config/environments.json", import.meta.url));
}

export function readEnvironmentsFile(configPath = defaultConfigPath()): EnvironmentsMap {
  const raw = readFileSync(configPath, "utf8");
  const parsed: unknown = JSON.parse(raw);
  if (!parsed || typeof parsed !== "object") {
    throw new Error(`Invalid environments config in ${configPath}: expected a JSON object.`);
  }
  return parsed as EnvironmentsMap;
}

export function validateEnvConfig(envName: PyrlynEnv, entry: Partial<EnvConfigEntry> | undefined): ResolvedEnvConfig {
  if (!entry || typeof entry !== "object") {
    throw new Error(`Missing environment "${envName}" in config/environments.json.`);
  }
  const siteUrl = (entry.siteUrl ?? "").trim();
  const subscribeEndpoint = (entry.subscribeEndpoint ?? "").trim();
  const turnstileSiteKey = (entry.turnstileSiteKey ?? "").trim();

  const errors: string[] = [];
  if (!siteUrl) errors.push("siteUrl is required");
  else if (!HTTP_URL.test(siteUrl)) errors.push(`siteUrl must be an http(s) URL (got "${siteUrl}")`);

  let newsletterEnabled = false;
  if (envName === "production") {
    if (siteUrl !== "https://pyrlyn.dev") errors.push("production siteUrl must be https://pyrlyn.dev");
    if (subscribeEndpoint !== PRODUCTION_SUBSCRIBE_ENDPOINT) errors.push("production subscribeEndpoint must be the reviewed HTTPS /v1/subscriptions endpoint");
    if (turnstileSiteKey && (!PRODUCTION_PUBLIC_KEY.test(turnstileSiteKey) || /todo|placeholder|example|changeme|^0x0+$/i.test(turnstileSiteKey)))
      errors.push("production turnstileSiteKey must be a configured public production site key, not a placeholder or test key");
    newsletterEnabled = Boolean(turnstileSiteKey);
  } else if (envName === "local") {
    const loopback = (raw: string, path: string): boolean => {
      try { const u = new URL(raw); return u.protocol === "http:" && ["localhost","127.0.0.1","[::1]"].includes(u.hostname) && u.pathname === path && !u.username && !u.password && !u.search && !u.hash; }
      catch { return false; }
    };
    if (!loopback(siteUrl, "/")) errors.push("local siteUrl must be an HTTP loopback URL");
    if (!loopback(subscribeEndpoint, "/subscribe")) errors.push("local subscribeEndpoint must be an HTTP loopback /subscribe URL");
    if (turnstileSiteKey !== LOCAL_TEST_KEY) errors.push("local development must use the approved test site key");
    newsletterEnabled = true;
  } else {
    if (subscribeEndpoint || turnstileSiteKey) errors.push("test newsletter endpoint and widget are not provisioned");
  }

  if (errors.length > 0) {
    throw new Error(`Invalid config for PYRLYN_ENV="${envName}": ${errors.join("; ")}`);
  }

  return { envName, siteUrl, subscribeEndpoint: newsletterEnabled ? subscribeEndpoint : "", turnstileSiteKey: newsletterEnabled ? turnstileSiteKey : "", newsletterEnabled };
}

export function resolveEnvName(raw: string | undefined): PyrlynEnv {
  const normalized = (raw ?? "").trim().toLowerCase();
  if (!normalized) return "local";
  if ((VALID_ENVS as readonly string[]).includes(normalized)) {
    return normalized as PyrlynEnv;
  }
  throw new Error(`Invalid PYRLYN_ENV="${raw}". Expected one of: ${VALID_ENVS.join(", ")}.`);
}

export function loadEnvConfig(
  env: Record<string, string | undefined> = process.env,
  environments: Partial<EnvironmentsMap> = readEnvironmentsFile(),
): ResolvedEnvConfig {
  const envName = resolveEnvName(env.PYRLYN_ENV);
  const base = environments[envName];
  const merged: Partial<EnvConfigEntry> = {
    siteUrl: (env.SITE_URL ?? "").trim() || base?.siteUrl,
    subscribeEndpoint: (env.SUBSCRIBE_ENDPOINT ?? "").trim() || base?.subscribeEndpoint,
    turnstileSiteKey: (env.TURNSTILE_SITE_KEY ?? "").trim() || base?.turnstileSiteKey,
  };
  return validateEnvConfig(envName, merged);
}
