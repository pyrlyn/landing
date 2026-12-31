import { strict as assert } from "node:assert";
import { test } from "node:test";
import { existsSync, readFileSync } from "node:fs";
import { projectDocsHref } from "../src/lib/project-docs.ts";

test("retired documentation mirrors link to verified upstream folders", () => {
  for (const project of ["aulo", "bindsmith", "cox", "ketch", "rtok", "runa", "stator", "swarfr", "weft"]) {
    assert.equal(projectDocsHref(project), `https://github.com/pyrlyn/${project}/tree/main/docs`);
    assert.equal(existsSync(new URL(`../content/docs/${project}`, import.meta.url)), false);
  }
  assert.equal(projectDocsHref("mailune"), undefined);
});

test("Viewlith links to its public repository rather than an unprovisioned website", () => {
  const projects = JSON.parse(readFileSync(new URL("../src/data/projects.json", import.meta.url), "utf8")) as Array<{ id: string; url?: string }>;
  assert.equal(projects.find((project) => project.id === "viewlith")?.url, "https://github.com/pyrlyn/viewlith");
  assert.equal(projects.find((project) => project.id === "mailune")?.url, "https://mailune.app");
  assert.equal(projects.find((project) => project.id === "rtok")?.url, "https://rtok.dev");
});
