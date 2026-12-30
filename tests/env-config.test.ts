import { strict as assert } from "node:assert";
import { test } from "node:test";
import { loadEnvConfig, readEnvironmentsFile, resolveEnvName, validateEnvConfig, PRODUCTION_SUBSCRIBE_ENDPOINT } from "../src/lib/env-config.ts";
import { configFromEnv } from "../src/lib/config.ts";

test("default/test/production-without-key are disabled; only explicit local enables mock", () => {
  const envs = readEnvironmentsFile();
  assert.equal(validateEnvConfig("local", envs.local).newsletterEnabled,true);
  for(const name of ["test","production"] as const) {
    const cfg=validateEnvConfig(name,envs[name]);
    assert.equal(cfg.newsletterEnabled,false);
    assert.equal(cfg.subscribeEndpoint,"");
    assert.equal(cfg.turnstileSiteKey,"");
  }
  assert.equal(configFromEnv({}).newsletterEnabled,false);
  assert.equal(configFromEnv({SITE_URL:"https://pyrlyn.dev"}).newsletterEnabled,false);
  assert.equal(configFromEnv({PYRLYN_ENV:"local"}).newsletterEnabled,true);
  assert.equal(configFromEnv({PYRLYN_ENV:"production"}).newsletterEnabled,false);
});
test("production requires reviewed origin/path and no test/placeholder key",()=>{
  const base={siteUrl:"https://pyrlyn.dev",subscribeEndpoint:PRODUCTION_SUBSCRIBE_ENDPOINT,turnstileSiteKey:""};
  for(const endpoint of ["http://subscriptions.pyrlyn.dev/v1/subscriptions", "https://subscriptions.pyrlyn.dev/v1/subscriptions?x=y","https://TODO-subscribe.pyrlyn.dev/subscribe","https://evil.example/v1/subscriptions","https://user@subscriptions.pyrlyn.dev/v1/subscriptions"]) assert.throws(()=>validateEnvConfig("production",{...base,subscribeEndpoint:endpoint}));
  for(const key of ["TODO_PRODUCTION_TURNSTILE_SITE_KEY","1x00000000000000000000AA","0xplaceholder123456789012","0x00000000000000000000"]) assert.throws(()=>validateEnvConfig("production",{...base,turnstileSiteKey:key}));
  // Syntactic fixture only. Never render/validate it against Cloudflare.
  const fixture="0x4Aabcdefghijklmno01234567";
  assert.equal(loadEnvConfig({PYRLYN_ENV:"production",TURNSTILE_SITE_KEY:fixture}).newsletterEnabled,true);
});
test("local mock cannot be pointed outside loopback, test remains unprovisioned",()=>{
  assert.throws(()=>loadEnvConfig({PYRLYN_ENV:"local",SUBSCRIBE_ENDPOINT:"https://evil.example/subscribe"}));
  assert.throws(()=>loadEnvConfig({PYRLYN_ENV:"test",SUBSCRIBE_ENDPOINT:PRODUCTION_SUBSCRIBE_ENDPOINT}));
  assert.throws(()=>resolveEnvName("staging"));
});
