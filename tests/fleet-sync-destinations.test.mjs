import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync, mkdirSync, mkdtempSync, readlinkSync, renameSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { DESTINATION_CHECK, FRESH_DESTINATION_ACTIVATE, FRESH_DESTINATION_STAGE, RETAIN_FLEET_STAGE } from "../bin/sync-fleet-harnesses.ts";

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
  git("restore", "--source=HEAD", "--staged", "--worktree", ".gitignore");
  const revisions = join(root, "ai/repos/.agent-skills-revisions");
  mkdirSync(revisions);
  const unrelated = join(revisions, "unrelated");
  renameSync(destination, unrelated);
  symlinkSync(unrelated, destination);
  assert.equal(check(revision), "ambiguous");
  rmSync(destination);
  const retained = join(revisions, revision);
  renameSync(unrelated, retained);
  symlinkSync(retained, destination);
  assert.equal(check(revision), "clean-selected");
  assert.equal(check(), "different-revision");
  writeFileSync(join(retained, "local-work"), "preserve");
  assert.equal(check(revision), "local-work");
  rmSync(installed);
  symlinkSync(retained, installed);
  assert.equal(check(revision), "ambiguous");
});

const hasGnuMoves = ["mv", "ln"].every(tool =>
  spawnSync(tool, ["--version"], { encoding: "utf8" }).stdout?.includes("GNU coreutils"),
);

test("fresh GNU activation preserves an existing destination and validates the stage", {
  skip: !hasGnuMoves,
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
  const switchArgs = ["--switch-to", "a".repeat(40), "--previous-revision", "b".repeat(40)];
  for (const [args, classification] of [
    [["--target", "unregistered"], "invalid-target"],
    [["--check-source", "--target", "local"], "invalid-arguments"],
    [["--check-destinations", "--target", "local"], "invalid-target"],
    [["--stage-only"], "invalid-target"],
    [["--stage-only", "--target", "local"], "invalid-target"],
    [["--switch-to", "a".repeat(40)], "invalid-switch"],
    [[...switchArgs], "invalid-target"],
    [[...switchArgs, "--target", "local"], "invalid-target"],
    [[...switchArgs, "--target", "omen.megabyte.space", "--rollback-slot", "bad/slot"], "invalid-switch"],
  ]) {
    const result = spawnSync(process.execPath, [
      "--experimental-strip-types", fileURLToPath(script),
      "--source-root", fileURLToPath(script), "--expected-revision", "0".repeat(40), "--json", ...args,
    ], { encoding: "utf8" });
    assert.equal(result.status, 1);
    assert.equal(JSON.parse(result.stderr).classification, classification);
  }
});

test("GNU stage retention is idempotent and leaves an existing checkout and link in place", {
  skip: !hasGnuMoves,
}, (t) => {
  const root = mkdtempSync(join(tmpdir(), "fleet-retained-stage-"));
  t.after(() => rmSync(root, { recursive: true }));
  const repos = join(root, "ai/repos");
  const active = join(repos, "agent-skills");
  const installed = join(root, ".agentskills");
  mkdirSync(active, { recursive: true });
  symlinkSync(active, installed);
  const work = join(active, "unpublished");
  writeFileSync(work, "preserve");
  const stageName = execFileSync("bash", ["-s", "--", root], {
    input: FRESH_DESTINATION_STAGE, encoding: "utf8",
  }).trim();
  const stage = join(repos, stageName, "checkout");
  mkdirSync(stage);
  const git = (...args) => execFileSync("git", ["-C", stage, ...args], { encoding: "utf8" }).trim();
  git("init", "-q");
  git("-c", "user.name=Test", "-c", "user.email=test@example.com", "commit", "--allow-empty", "-qm", "fixture");
  const revision = git("rev-parse", "HEAD");
  const retain = (name) => spawnSync("bash", ["-s", "--", revision, name, root], {
    input: RETAIN_FLEET_STAGE, encoding: "utf8",
  });
  assert.equal(retain("check").stdout.trim(), "absent");
  writeFileSync(join(stage, "unexpected"), "partial transfer");
  assert.notEqual(retain(stageName).status, 0);
  rmSync(join(stage, "unexpected"));
  assert.equal(retain(stageName).stdout.trim(), "retained");
  assert.equal(retain("check").stdout.trim(), "retained");
  assert.equal(existsSync(join(repos, stageName)), false);
  assert.equal(existsSync(work), true);
  assert.equal(readlinkSync(installed), active);
  const retained = join(repos, ".agent-skills-revisions", revision);
  writeFileSync(join(retained, "local"), "local change");
  assert.notEqual(retain("check").status, 0);
});

function stagedFixture(t) {
  const root = mkdtempSync(join(tmpdir(), "fleet-stage-check-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const name = execFileSync("bash", ["-s", "--", root], { input: FRESH_DESTINATION_STAGE, encoding: "utf8" }).trim();
  const repos = join(root, "ai/repos");
  const stage = join(repos, name, "checkout");
  const installed = join(root, ".agentskills");
  const destination = join(repos, "agent-skills");
  mkdirSync(stage);
  const git = (...args) => execFileSync("git", ["-C", stage, ...args], { encoding: "utf8" }).trim();
  git("init", "-q");
  git("-c", "user.name=Test", "-c", "user.email=test@example.com", "commit", "--allow-empty", "-qm", "fixture");
  const revision = git("rev-parse", "HEAD");
  function reject(script, stageName = name) {
    const result = spawnSync("bash", ["-s", "--", revision, stageName, root], { input: script, encoding: "utf8" });
    assert.ifError(result.error);
    assert.notEqual(result.status, 0, result.stdout);
    assert.equal(existsSync(stage), true, result.stderr);
    assert.equal(existsSync(destination), false);
    assert.equal(existsSync(join(repos, ".agent-skills-revisions", revision)), false);
  }
  return { reject, root, git, installed, name };
}

test("occupied installation paths never consume the stage", { skip: !hasGnuMoves }, t => {
  const { reject, installed, root } = stagedFixture(t);
  writeFileSync(installed, "preserve");
  reject(FRESH_DESTINATION_ACTIVATE);
  assert.equal(readFileSync(installed, "utf8"), "preserve");
  rmSync(installed);
  mkdirSync(installed);
  reject(FRESH_DESTINATION_ACTIVATE);
  rmSync(installed, { recursive: true });
  for (const target of [root, join(root, "absent")]) {
    symlinkSync(target, installed);
    reject(FRESH_DESTINATION_ACTIVATE);
    assert.equal(readlinkSync(installed), target);
    rmSync(installed);
  }
});

for (const [action, script] of [["activate", FRESH_DESTINATION_ACTIVATE], ["retain", RETAIN_FLEET_STAGE]]) {
  test(action + " refuses noncanonical stage names", { skip: !hasGnuMoves }, t => {
    const { reject, name } = stagedFixture(t);
    reject(script, "./" + name);
  });
  test(action + " preserves linked worktree registrations", { skip: !hasGnuMoves }, t => {
    const { reject, root, git } = stagedFixture(t);
    git("worktree", "add", "-q", "--detach", join(root, "sibling"), "HEAD");
    reject(script);
  });
}
