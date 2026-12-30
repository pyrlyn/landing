import { strict as assert } from "node:assert";
import { test } from "node:test";
import { createNewsletterFlow, NewsletterVerificationError, type NewsletterDraft, type NewsletterPhase } from "../src/lib/newsletter.ts";
import { createTurnstileLoader, requestTurnstileToken, type TurnstileApi, type TurnstileOptions } from "../src/lib/turnstile.ts";

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((ok, fail) => { resolve = ok; reject = fail; });
  return { promise, resolve, reject };
}

function harness() {
  let draft: NewsletterDraft = { email: "fixture@example.invalid", consent: true, website: "" };
  const phases: NewsletterPhase[] = [];
  const issues: {kind: string; message: string}[] = [];
  const verified: {signal: AbortSignal; task: ReturnType<typeof deferred<string>>}[] = [];
  const posted: {payload: unknown; task: ReturnType<typeof deferred<Response>>}[] = [];
  const flow = createNewsletterFlow({
    readDraft: () => ({ ...draft }),
    verify(signal) {
      const task = deferred<string>();
      verified.push({signal, task});
      return task.promise;
    },
    post(payload) {
      const task = deferred<Response>();
      posted.push({payload, task});
      return task.promise;
    },
    onPhase: (phase) => phases.push(phase),
    onIssue: (kind, message) => issues.push({kind, message}),
  });
  return {flow, phases, issues, verified, posted, edit: (patch: Partial<NewsletterDraft>) => { draft = {...draft,...patch}; }};
}

const tick = () => Promise.resolve();
const receipt = () => Response.json({ok: true}, {status: 202});

test("idle, bad address, missing consent and filled honeypot never start verification or post", async () => {
  const h = harness();
  assert.equal(h.verified.length, 0);
  for (const draft of [{email:"bad"}, {email:"fixture@example.invalid",consent:false}, {consent:true,website:"bot"}]) {
    h.edit(draft);
    await h.flow.submit();
  }
  assert.deepEqual(h.issues.map(i => i.kind), ["email","consent","request"]);
  assert.equal(h.verified.length, 0);
  assert.equal(h.posted.length, 0);
});

test("one valid click checks, auto-posts once, and duplicate clicks cannot repost", async () => {
  const h = harness();
  const attempt = h.flow.submit();
  await h.flow.submit();
  assert.equal(h.verified.length, 1);
  assert.deepEqual(h.phases, ["checking"]);
  assert.equal(h.posted.length, 0);
  h.verified[0].task.resolve("fixture-token");
  await tick();
  assert.deepEqual(h.phases, ["checking","sending"]);
  assert.equal(h.posted.length, 1);
  assert.deepEqual(h.posted[0].payload, {email:"fixture@example.invalid",domain:"pyrlyn.dev",consent:true,consent_version:"newsletter-interest-v1",website:"",turnstileToken:"fixture-token"});
  await h.flow.submit();
  assert.equal(h.posted.length, 1);
  h.posted[0].task.resolve(receipt());
  await attempt;
  await h.flow.submit();
  assert.deepEqual(h.phases, ["checking","sending","received"]);
  assert.equal(h.posted.length, 1);
  h.flow.reset();
  assert.equal(h.phases.at(-1), "idle");
});

test("edit and revoke cancel pending attempts; late callbacks cannot post", async () => {
  const h = harness();
  const a = h.flow.submit();
  h.edit({email:"other@example.invalid"});
  h.flow.invalidate();
  assert.equal(h.verified[0].signal.aborted, true);
  const b = h.flow.submit();
  h.verified[0].task.resolve("stale-token");
  await a;
  assert.equal(h.posted.length, 0);
  h.edit({consent:false});
  h.flow.invalidate();
  h.verified[1].task.resolve("stale-token-2");
  await b;
  assert.equal(h.posted.length, 0);
  h.edit({consent:true});
  const c = h.flow.submit();
  h.verified[2].task.resolve("fresh-token");
  await tick();
  assert.equal(h.posted.length, 1);
  assert.match(JSON.stringify(h.posted[0].payload), /other@example.invalid.*fresh-token/);
  h.posted[0].task.resolve(receipt());
  await c;
});

test("draft changes without a DOM event still prevent sending", async () => {
  const h = harness();
  const a = h.flow.submit();
  h.edit({consent:false});
  h.verified[0].task.resolve("stale-token");
  await a;
  assert.equal(h.posted.length, 0);
  assert.equal(h.phases.at(-1), "idle");
});

test("verification failure, invalid token, API failure and network error require fresh click/token", async () => {
  const h = harness();
  let a = h.flow.submit();
  h.verified[0].task.reject(new NewsletterVerificationError("security check expired. please verify again."));
  await a;
  assert.match(h.issues.at(-1)?.message ?? "", /expired/);
  assert.equal(h.posted.length, 0);
  a = h.flow.submit();
  h.verified[1].task.resolve("");
  await a;
  assert.equal(h.posted.length, 0);
  a = h.flow.submit();
  h.verified[2].task.resolve("fresh-1");
  await tick();
  h.posted[0].task.resolve(Response.json({error:"do not reflect"},{status:403}));
  await a;
  assert.match(h.issues.at(-1)?.message ?? "", /security verification failed/);
  a = h.flow.submit();
  h.verified[3].task.resolve("fresh-2");
  await tick();
  h.posted[1].task.reject(new Error("private error"));
  await a;
  assert.match(h.issues.at(-1)?.message ?? "", /network error/);
  assert.equal(h.phases.at(-1), "idle");
  assert.equal(h.verified.length, 4);
  assert.equal(h.posted.length, 2);
});

function fakeApi() {
  let opts!: TurnstileOptions;
  const events: string[] = [];
  const api: TurnstileApi = {
    ready: callback => callback(),
    render: (_container, options) => { opts = options; events.push("render"); return "widget"; },
    execute: () => events.push("execute"),
    remove: id => { assert.equal(id,"widget"); events.push("remove"); },
  };
  return {api, events, options: () => opts};
}
const container = {} as HTMLElement;

test("managed widget executes only on explicit request and removes after first token", async () => {
  const f = fakeApi();
  const abort = new AbortController();
  assert.deepEqual(f.events, []);
  const p = requestTurnstileToken(f.api, container, "fixture", abort.signal);
  const o = f.options();
  assert.equal(o.appearance, "interaction-only");
  assert.equal(o.execution, "execute");
  assert.equal(o.action, "subscribe");
  assert.equal(o["response-field"], false);
  assert.equal(o.retry, "never");
  assert.deepEqual(f.events, ["render","execute"]);
  o.callback("first");
  o.callback("late");
  o["expired-callback"]();
  assert.equal(await p, "first");
  assert.deepEqual(f.events, ["render","execute","remove"]);
});

test("widget failure, expiry, timeout, unsupported and cancellation clean up once", async () => {
  for (const cb of ["error-callback","expired-callback","timeout-callback","unsupported-callback"] as const) {
    const f = fakeApi();
    const p = requestTurnstileToken(f.api,container,"fixture",new AbortController().signal);
    f.options()[cb]();
    f.options().callback("stale");
    await assert.rejects(p, NewsletterVerificationError);
    assert.deepEqual(f.events, ["render","execute","remove"]);
  }
  const f = fakeApi();
  const abort = new AbortController();
  const p = requestTurnstileToken(f.api,container,"fixture",abort.signal);
  abort.abort();
  f.options().callback("late");
  await assert.rejects(p, /cancelled/);
  assert.deepEqual(f.events, ["render","execute","remove"]);
  await assert.rejects(requestTurnstileToken(f.api,container,"fixture",abort.signal), /cancelled/);
  assert.deepEqual(f.events, ["render","execute","remove"]);
  const t = fakeApi();
  await assert.rejects(requestTurnstileToken(t.api,container,"fixture",new AbortController().signal,2), /timed out/);
  assert.deepEqual(t.events, ["render","execute","remove"]);
});

test("script is lazy, concurrent requests share it, load failure is removed and retry succeeds", async () => {
  class Script extends EventTarget {
    src = "";
    async = false;
    removed = false;
    remove() { this.removed = true; }
  }
  const scripts: Script[] = [];
  let ready: TurnstileApi | undefined;
  const doc = {createElement: () => new Script(),head:{append: (s:Script) => scripts.push(s)}} as unknown as Document;
  const load = createTurnstileLoader(doc, () => ready, 50);
  assert.equal(scripts.length,0);
  const a = load();
  assert.equal(load(),a);
  assert.equal(scripts.length,1);
  assert.equal(scripts[0].src,"https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit");
  scripts[0].dispatchEvent(new Event("error"));
  await assert.rejects(a,/failed to load/);
  assert.equal(scripts[0].removed,true);
  const b = load();
  ready = fakeApi().api;
  scripts[1].dispatchEvent(new Event("load"));
  assert.equal(await b,ready);
  assert.equal(await load(),ready);
  assert.equal(scripts.length,2);
});

test("script load timeout removes the script and allows retry", async () => {
  class Script extends EventTarget { src = ""; async = false; removed = false; remove() {this.removed = true;} }
  const scripts: Script[] = [];
  const doc = {createElement: () => new Script(),head:{append: (s:Script) => scripts.push(s)}} as unknown as Document;
  const load = createTurnstileLoader(doc, () => undefined, 2);
  await assert.rejects(load(),/failed to load/);
  assert.equal(scripts[0].removed,true);
  await assert.rejects(load(),/failed to load/);
  assert.equal(scripts.length,2);
});
