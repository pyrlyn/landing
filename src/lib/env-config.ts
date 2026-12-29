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
}

export type EnvironmentsMap = Record<PyrlynEnv, EnvConfigEntry>;

const VALID_ENVS: readonly PyrlynEnv[] = ["local", "test", "production"];
const HTTP_URL = /^https?:\/\/\S+$/;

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

  if (!subscribeEndpoint) errors.push("subscribeEndpoint is required");
  else if (!HTTP_URL.test(subscribeEndpoint)) errors.push(`subscribeEndpoint must be an http(s) URL (got "${subscribeEndpoint}")`);

  if (!turnstileSiteKey) errors.push("turnstileSiteKey is required");

  if (errors.length > 0) {
    throw new Error(`Invalid config for PYRLYN_ENV="${envName}": ${errors.join("; ")}`);
  }

  return { envName, siteUrl, subscribeEndpoint, turnstileSiteKey };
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
