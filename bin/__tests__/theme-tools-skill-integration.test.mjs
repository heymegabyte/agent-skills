import assert from "node:assert/strict";
import { test } from "node:test";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";

test("every canonical skill routes through the theme.tools ecosystem contract", () => {
  const root = resolve(import.meta.dirname, "../..");
  const result = spawnSync(process.execPath, ["bin/check-theme-tools-skill-integration.mjs"], { cwd: root, encoding: "utf8" });
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
  assert.match(result.stdout, /PASS theme\.tools skill integration/);
});

test("the generated provider skill carries the reviewed integration contract", t => {
  const root = resolve(import.meta.dirname, "../..");
  const dir = mkdtempSync(resolve(tmpdir(), "provider contract "));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const spec = resolve(dir, "spec.json");
  const output = resolve(dir, "sample");
  writeFileSync(spec, JSON.stringify({
    openapi: "3.1.1", info: { title: "Sample", version: "1", "x-spec-url": "https://example.invalid/spec?private=fixture" },
    paths: { "/items": { get: { responses: { 204: { description: "Empty" } } } } },
  }));
  const result = spawnSync(process.execPath, ["bin/forge-skill-from-openapi.mjs", spec, output],
    { cwd: root, encoding: "utf8", timeout: 15000 });
  assert.equal(result.status, 0, result.stderr);
  const guide = readFileSync(resolve(output, "SKILL.md"), "utf8");
  const template = readFileSync(resolve(root, "forge-templates/SKILL.md.tpl"), "utf8");
  const heading = "## Theme.tools ecosystem contract (required)";
  assert.ok(template.includes(heading));
  assert.equal(guide.slice(guide.indexOf(heading)), template.slice(template.indexOf(heading)));
  assert.doesNotMatch(guide, /private=fixture/);
});
