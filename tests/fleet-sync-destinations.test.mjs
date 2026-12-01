import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readlinkSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { DESTINATION_CHECK, FRESH_DESTINATION_ACTIVATE, FRESH_DESTINATION_STAGE } from "../bin/sync-fleet-harnesses.ts";

test("destination preflight preserves local work and rejects ambiguous paths", (t) => {
  const root = mkdtempSync(join(tmpdir(), "fleet-custody-"));
  t.after(() => rmSync(root, { recursive: true }));
  const destination = join(root, "ai/repos/agent-skills");
  const installed = join(root, ".agentskills");
  const git = (...args) => execFileSync("git", ["-C", destination, ...args], { encoding: "utf8" }).trim();
  const check = (revision = "0".repeat(40)) => execFileSync("bash", ["-s", "--", revision, root], {
    input: DESTINATION_CHECK, encoding: "utf8",
  }).trim();

  assert.equal(check(), "absent");
  mkdirSync(destination, { recursive: true });
  symlinkSync(root, installed);
  assert.equal(check(), "ambiguous");
  rmSync(installed);
  symlinkSync(destination, installed);
  assert.equal(check(), "ambiguous");

  git("init", "-q");
  writeFileSync(join(destination, ".gitignore"), "ignored\n");
  git("add", ".gitignore");
  git("-c", "user.name=Test", "-c", "user.email=test@example.com", "commit", "-qm", "fixture");
  const revision = git("rev-parse", "HEAD");
  assert.equal(check(revision), "clean-selected");
  assert.equal(check(), "different-revision");
  for (const name of ["ignored", "untracked"]) {
    const path = join(destination, name);
    writeFileSync(path, "local state");
    assert.equal(check(revision), "local-work");
    rmSync(path);
  }
  writeFileSync(join(destination, ".gitignore"), "changed\n");
  assert.equal(check(revision), "local-work");
  git("add", ".gitignore");
  assert.equal(check(revision), "local-work");
  assert.equal(git("diff", "--cached", "--name-only"), ".gitignore");
});

test("fresh Linux activation preserves an existing destination and validates the stage", {
  skip: process.platform !== "linux",
}, (t) => {
  const root = mkdtempSync(join(tmpdir(), "fleet-fresh-destination-"));
  t.after(() => rmSync(root, { recursive: true }));
  const stageName = execFileSync("bash", ["-s", "--", root], {
    input: FRESH_DESTINATION_STAGE, encoding: "utf8",
  }).trim();
  assert.match(stageName, /^\.agent-skills-stage\.[a-zA-Z0-9]{10}$/);
  const repos = join(root, "ai/repos");
  const stage = join(repos, stageName, "checkout");
  const destination = join(repos, "agent-skills");
  const installed = join(root, ".agentskills");
  const activate = (revision) => spawnSync("bash", ["-s", "--", revision, stageName, root], {
    input: FRESH_DESTINATION_ACTIVATE, encoding: "utf8",
  });
  assert.notEqual(activate("0".repeat(40)).status, 0);
  assert.equal(existsSync(installed), false);

  mkdirSync(stage);
  const git = (...args) => execFileSync("git", ["-C", stage, ...args], { encoding: "utf8" }).trim();
  git("init", "-q");
  git("-c", "user.name=Test", "-c", "user.email=test@example.com", "commit", "--allow-empty", "-qm", "fixture");
  const revision = git("rev-parse", "HEAD");
  mkdirSync(destination);
  const sentinel = join(destination, "local-work");
  writeFileSync(sentinel, "preserve");
  assert.notEqual(activate(revision).status, 0);
  assert.equal(existsSync(stage), true);
  assert.equal(existsSync(sentinel), true);
  assert.equal(existsSync(installed), false);
  rmSync(sentinel);
  rmSync(destination, { recursive: true });

  assert.equal(activate(revision).status, 0);
  assert.equal(readlinkSync(installed), destination);
  assert.equal(existsSync(join(repos, stageName)), false);
  assert.notEqual(activate(revision).status, 0);
  assert.equal(readlinkSync(installed), destination);
});

test("fleet selection rejects unregistered and inapplicable targets before destination checks", () => {
  const script = new URL("../bin/sync-fleet-harnesses.ts", import.meta.url);
  for (const [args, classification] of [
    [["--target", "unregistered"], "invalid-target"],
    [["--check-source", "--target", "local"], "invalid-arguments"],
    [["--check-destinations", "--target", "local"], "invalid-target"],
  ]) {
    const result = spawnSync(process.execPath, [
      "--experimental-strip-types", fileURLToPath(script),
      "--source-root", fileURLToPath(script), "--expected-revision", "0".repeat(40), "--json", ...args,
    ], { encoding: "utf8" });
    assert.equal(result.status, 1);
    assert.equal(JSON.parse(result.stderr).classification, classification);
  }
});
