import { strict as assert } from "node:assert";
import { test } from "node:test";
import { existsSync } from "node:fs";
import { projectDocsHref } from "../src/lib/project-docs.ts";

test("retired documentation mirrors link to verified upstream folders", () => {
  for (const project of ["aulo", "bindsmith", "cox", "ketch", "rtok", "runa", "stator", "swarfr", "weft"]) {
    assert.equal(projectDocsHref(project), `https://github.com/pyrlyn/${project}/tree/main/docs`);
    assert.equal(existsSync(new URL(`../content/docs/${project}`, import.meta.url)), false);
  }
  assert.equal(projectDocsHref("mailune"), undefined);
});
