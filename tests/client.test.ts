import { strict as assert } from "node:assert";
import { test } from "node:test";
import { label, money } from "../src/scripts/plans.ts";

test("plan feature codes read as text", () => {
  assert.equal(label("team_sync"), "Team sync");
  assert.equal(label("max-devices"), "Max devices");
});

test("plan prices drop .00 for whole amounts", () => {
  assert.equal(money({ minor: 0, currency: "USD" }), "$0");
  assert.equal(money({ minor: 990, currency: "USD" }), "$9.90");
  assert.equal(money({ minor: 1000, currency: "USD" }), "$10");
  assert.equal(money({ minor: 500, currency: "JPY" }), "¥500");
});
