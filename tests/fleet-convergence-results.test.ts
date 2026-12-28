import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { runFleet55RepoMultiAxisConvergence as run } from "../bin/fleet-55-repo-multi-axis-converger.ts";

function fixture(t: TestContext) {
  const reposRoot = mkdtempSync(join(tmpdir(), "fleet fixture "));
  t.after(() => rmSync(reposRoot, { recursive: true, force: true }));
  const repo = join(reposRoot, "example.test");
  const cli = (...args: string[]) => {
    const file = fileURLToPath(new URL("../bin/fleet-55-repo-multi-axis-converger.ts", import.meta.url));
    const result = spawnSync(process.execPath, [file, "--root", reposRoot, ...args], {
      cwd: reposRoot, env: { HOME: reposRoot }, encoding: "utf8", timeout: 10000,
    });
    assert.ifError(result.error);
    return result;
  };
  return { reposRoot, repo, cli };
}

test("empty fleets and incomplete preserved repositories fail the CLI without writes", t => {
  const { repo, cli } = fixture(t);
  const empty = cli();
  assert.equal(empty.status, 1);
  assert.equal(JSON.parse(empty.stdout).ok, false);
  mkdirSync(repo);
  const result = cli("--preserve-clean", "other, example.test");
  assert.equal(result.status, 1);
  assert.equal(JSON.parse(result.stdout).incompleteRepositories[0].repoName, "example.test");
  assert.deepEqual(readdirSync(repo), []);
  assert.notEqual(cli("--unknown").status, 0);
  assert.deepEqual(readdirSync(repo), []);
});

test("preserved frontend files count identically and empty files fail readiness", async t => {
  const { repo, reposRoot } = fixture(t);
  mkdirSync(repo);
  assert.equal((await run({ reposRoot })).ok, true);
  mkdirSync(join(repo, "frontend"));
  renameSync(join(repo, "public"), join(repo, "frontend/public"));
  const options = { reposRoot, preserveCleanRepos: ["example.test"] };
  const result = await run(options);
  assert.equal(result.securityTxtConverged, 1);
  assert.equal(result.llmsTxtConverged, 1);
  assert.equal(result.robotsTxtConverged, 1);
  assert.equal(result.ok, true);
  writeFileSync(join(repo, "AGENTS.md"), "  ");
  const bad = await run(options);
  assert.equal(bad.ok, false);
  assert.equal(bad.agentsMdConverged, 0);
  assert.deepEqual(bad.incompleteRepositories[0].missing, ["agentsMdReady"]);
});

test("invalid manifests survive inspection in both modes", async t => {
  const { repo, reposRoot } = fixture(t);
  mkdirSync(repo);
  const manifest = join(repo, "theme.tools.json");
  for (const invalid of ["{", "null", "[]", '{"schemaVersion":"2"}', '{"schemaVersion":2}', '{"schemaVersion":3}']) {
    writeFileSync(manifest, invalid);
    for (const preserveCleanRepos of [[], ["example.test"]]) {
      const result = await run({ reposRoot, preserveCleanRepos });
      assert.equal(readFileSync(manifest, "utf8"), invalid);
      assert.equal(result.themeToolsV2Converged, 0);
      assert.equal(result.ok, false);
    }
  }
});

test("one failed write keeps other repository results and excludes directories", async t => {
  const { repo, reposRoot } = fixture(t);
  mkdirSync(join(repo, "AGENTS.md"), { recursive: true });
  writeFileSync(join(repo, "openspec"), "occupied");
  mkdirSync(join(reposRoot, "good.test"));
  const result = await run({ reposRoot });
  assert.equal(result.ok, false);
  assert.equal(result.totalRepositories, 2);
  assert.equal(result.agentsMdConverged, 1);
  assert.equal(result.incompleteRepositories.length, 1);
  assert.equal(result.incompleteRepositories[0].failed, true);
});

test("generated dates and page traces stay valid and repeat runs leave the adapter intact", async t => {
  const { reposRoot, repo } = fixture(t);
  mkdirSync(repo);
  await run({ reposRoot });
  const policy = readFileSync(join(repo, "public/.well-known/security.txt"), "utf8");
  const expiry = Date.parse(/^Expires: (.+)$/m.exec(policy)![1]);
  assert.ok(expiry > Date.now() && expiry < Date.now() + 365 * 86400000);
  const path = join(repo, "src/theme-tools-thin-shell.ts");
  const original = readFileSync(path, "utf8");
  const { buildStreamlinedPageContext: context } = await import(pathToFileURL(path).href);
  const unsampled = "00-" + "a".repeat(32) + "-" + "b".repeat(16) + "-00";
  assert.equal(context("/", unsampled).traceparent, unsampled);
  assert.notEqual(context().traceparent, context().traceparent);
  const zero = "00-" + "0".repeat(32) + "-" + "0".repeat(16) + "-01";
  assert.notEqual(context("/", zero).traceparent, zero);
  assert.equal((await run({ reposRoot })).ok, true);
  assert.equal(readFileSync(path, "utf8"), original);
});

test("version one upgrades retain custom fields and missing HTML markers are inserted once", async t => {
  const { reposRoot, repo } = fixture(t);
  mkdirSync(repo);
  const manifest = join(repo, "theme.tools.json");
  writeFileSync(manifest, JSON.stringify({ schemaVersion: 1, local: "keep" }));
  const index = join(repo, "index.html");
  writeFileSync(index, '<head><meta name="theme-color" content="red"><script type="speculationrules">{}</script><!-- ad_storage --></head>');
  const first = await run({ reposRoot });
  assert.equal(first.ok, true);
  assert.equal(first.htmlFilesEnhancedTotal, 1);
  assert.equal(JSON.parse(readFileSync(manifest, "utf8")).local, "keep");
  const html = readFileSync(index, "utf8");
  assert.match(html, /x-sovereign-telemetry-pillars/);
  assert.equal((await run({ reposRoot })).htmlFilesEnhancedTotal, 0);
  assert.equal(readFileSync(index, "utf8"), html);
});
