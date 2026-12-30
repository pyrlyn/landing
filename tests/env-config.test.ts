import { strict as assert } from "node:assert";
import { test } from "node:test";
import { loadEnvConfig, readEnvironmentsFile, resolveEnvName, validateEnvConfig } from "../src/lib/env-config.ts";
import { configFromEnv } from "../src/lib/config.ts";

test("environments.json defines local, test and production with required fields", () => {
  const envs = readEnvironmentsFile();
  for (const name of ["local", "test", "production"] as const) {
    const resolved = validateEnvConfig(name, envs[name]);
    assert.equal(resolved.envName, name);
    assert.ok(resolved.siteUrl.startsWith("http"));
    assert.ok(resolved.subscribeEndpoint.startsWith("http"));
    assert.ok(resolved.turnstileSiteKey.length > 0);
  }
});

test("PYRLYN_ENV defaults to local and switches cleanly", () => {
  assert.equal(resolveEnvName(undefined), "local");
  assert.equal(resolveEnvName(""), "local");
  assert.equal(resolveEnvName("test"), "test");
  assert.equal(resolveEnvName("PRODUCTION"), "production");

  const localCfg = loadEnvConfig({});
  assert.equal(localCfg.envName, "local");
  assert.equal(localCfg.turnstileSiteKey, "1x00000000000000000000AA");

  const prodCfg = configFromEnv({ PYRLYN_ENV: "production" });
  assert.equal(prodCfg.envName, "production");
  assert.equal(prodCfg.siteUrl, "https://pyrlyn.dev");
});

test("invalid PYRLYN_ENV fails loudly", () => {
  assert.throws(() => resolveEnvName("staging"), /Invalid PYRLYN_ENV/);
});

test("missing or invalid required fields fail validation clearly", () => {
  assert.throws(
    () => validateEnvConfig("production", { siteUrl: "", subscribeEndpoint: "https://a.test", turnstileSiteKey: "k" }),
    /siteUrl is required/,
  );
  assert.throws(
    () => validateEnvConfig("production", { siteUrl: "https://pyrlyn.dev", subscribeEndpoint: "not-a-url", turnstileSiteKey: "k" }),
    /subscribeEndpoint must be an http\(s\) URL/,
  );
  assert.throws(
    () => validateEnvConfig("production", { siteUrl: "https://pyrlyn.dev", subscribeEndpoint: "https://a.test", turnstileSiteKey: "" }),
    /turnstileSiteKey is required/,
  );
});

test("env overrides take precedence over environments.json", () => {
  const c = loadEnvConfig({
    PYRLYN_ENV: "test",
    SUBSCRIBE_ENDPOINT: "https://override.test/sub",
    TURNSTILE_SITE_KEY: "2x00000000000000000000AB",
  });
  assert.equal(c.envName, "test");
  assert.equal(c.subscribeEndpoint, "https://override.test/sub");
  assert.equal(c.turnstileSiteKey, "2x00000000000000000000AB");
});
