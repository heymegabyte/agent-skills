import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(new URL("../bin/estate-theme-tools-converge.ts", import.meta.url));

function fixture(t: TestContext) {
  const root = mkdtempSync(join(tmpdir(), "estate test "));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  function repo(name: string, manifest?: string) {
    const path = join(root, name);
    mkdirSync(join(path, ".git"), { recursive: true });
    const file = join(path, "theme.tools.json");
    if (manifest !== undefined) writeFileSync(file, manifest);
    return file;
  }
  function run() {
    const result = spawnSync(process.execPath, [script, "--root", root], {
      env: { HOME: root, PATH: root }, cwd: root, encoding: "utf8", timeout: 5000,
    });
    assert.ifError(result.error);
    const receipt = JSON.parse(result.stdout);
    assert.equal(result.status, receipt.ok ? 0 : 1, result.stderr);
    return receipt;
  }
  return { root, repo, run };
}

test("empty inventories and unrelated folders cannot certify coverage", t => {
  const { root, run } = fixture(t);
  mkdirSync(join(root, "downloads"));
  const result = run();
  assert.equal(result.ok, false);
  assert.equal(result.repositoriesConverged, 0);
  assert.equal(existsSync(join(root, "downloads/theme.tools.json")), false);
});

test("preserve current bindings without inferring blog, merge or project adoption", t => {
  const { root, repo, run } = fixture(t);
  const manifest = JSON.stringify({
    project: "swarml.ink", schemaVersion: 2, consumerMode: "thin-shell", custom: "retained",
    boundPackages: ["@theme.tools/ui"], runtimeAdapterPath: "src/theme-tools-thin-shell.ts",
  });
  const file = repo("swarml.ink", manifest);
  mkdirSync(join(root, "swarml.ink/snapshots"));
  mkdirSync(join(root, "swarml.ink/content/posts"), { recursive: true });
  writeFileSync(join(root, "swarml.ink/content/posts/index.json"), "[]");
  const result = run();
  assert.equal(result.ok, true);
  assert.equal(readFileSync(file, "utf8"), manifest);
  assert.deepEqual(result.projects[0].boundPackages, ["@theme.tools/ui"]);
  assert.equal(result.projects[0].blogIntegrated, false);
  assert.equal(result.projects[0].blogIndexPresent, true);
  assert.deepEqual(result.projects[0].contributedModules, []);
  assert.equal(result.sharedModulesMergedCount, 0);
  assert.deepEqual(result.sharedModulesMerged, []);
  assert.equal(result.paperclipProjectsConverged, 0);
  assert.deepEqual(JSON.parse(readFileSync(join(root, "swarml.ink/snapshots/theme-tools-estate-convergence.json"), "utf8")), result);
});

test("bad manifests remain unchanged while independent upgrades and creation succeed", t => {
  const { repo, run } = fixture(t);
  const malformed = repo("a", "{");
  const mismatch = repo("b", '{"schemaVersion":1,"project":"elsewhere"}');
  const old = repo("c", '{"schemaVersion":1,"project":"c","custom":7,"boundPackages":["@theme.tools/inbox"]}');
  const fresh = repo("trust.example");
  const linked = repo("d");
  symlinkSync(malformed, linked);
  const result = run();
  assert.equal(result.ok, false);
  assert.equal(result.repositoriesConverged, 2);
  assert.deepEqual(result.failedRepositories, ["a", "b", "d"]);
  assert.equal(readFileSync(malformed, "utf8"), "{");
  assert.equal(JSON.parse(readFileSync(mismatch, "utf8")).project, "elsewhere");
  const upgraded = JSON.parse(readFileSync(old, "utf8"));
  assert.equal(upgraded.custom, 7);
  assert.equal(upgraded.schemaVersion, 2);
  assert.ok(upgraded.boundPackages.includes("@theme.tools/inbox"));
  assert.ok(JSON.parse(readFileSync(fresh, "utf8")).boundPackages.includes("@theme.tools/auth"));
  assert.deepEqual(run().projects, result.projects);
});
