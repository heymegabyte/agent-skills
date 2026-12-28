import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { type TestContext } from "node:test";

const cli = join(import.meta.dirname, "../bin/sync-fleet-harnesses.ts");

function fixture(t: TestContext) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "fleet evidence ")));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const source = join(root, "source");
  const installed = join(root, "installed");
  const env = {
    HOME: root, PATH: process.env.PATH, GIT_CONFIG_NOSYSTEM: "1", GIT_CONFIG_GLOBAL: "/dev/null",
    GIT_ALLOW_PROTOCOL: "file", GIT_TERMINAL_PROMPT: "0",
  };
  const git = (...args: string[]) => execFileSync("git", ["-C", source, ...args], {
    env, encoding: "utf8", timeout: 5_000,
  }).trim();
  mkdirSync(source);
  git("init", "-q", "--initial-branch=main", "--object-format=sha1");
  git("config", "user.name", "Fixture");
  git("config", "user.email", "fixture@example.invalid");
  git("commit", "--allow-empty", "-qm", "fixture");
  const revision = git("rev-parse", "HEAD");
  git("update-ref", "refs/remotes/origin/main", revision);

  function probe(selected = source, extra: string[] = [], vars: NodeJS.ProcessEnv = {}) {
    const child = spawnSync(process.execPath, [
      cli, "--check-source", "--json", "--source-root", selected, "--expected-revision", revision,
      "--installed-link", installed, ...extra,
    ], { env: { ...env, ...vars }, cwd: root, encoding: "utf8", timeout: 10_000 });
    assert.ifError(child.error);
    assert.ok(child.status === 0 || child.status === 1, child.stderr);
    assert.equal(child.status === 0 ? child.stderr : child.stdout, "");
    return { status: child.status, output: JSON.parse(child.stdout || child.stderr) };
  }
  function rejects(reason: string, ...args: Parameters<typeof probe>) {
    const { status, output } = probe(...args);
    assert.equal(status, 1);
    assert.equal(output.ok, false);
    assert.equal(output.classification, reason);
  }
  return { source, root, installed, git, revision, probe, rejects };
}

test("a directory within a checkout cannot stand in for its worktree root", t => {
  const { source, rejects } = fixture(t);
  const child = join(source, "empty");
  mkdirSync(child);
  rejects("invalid-source-root", child);
  rejects("invalid-source-root", join(source, "missing"));
});

test("a same-named local tag cannot substitute for a remote tracking branch", t => {
  const { git, revision, rejects } = fixture(t);
  git("tag", "origin/main", revision);
  git("commit", "--allow-empty", "-qm", "advance");
  git("update-ref", "refs/remotes/origin/main", git("rev-parse", "HEAD"));
  git("switch", "-q", "--detach", revision);
  rejects("divergent-selected-source");
  git("update-ref", "-d", "refs/remotes/origin/main");
  rejects("invalid-source-root");
});

test("hidden untracked work invalidates a clean receipt", t => {
  const { git, source, rejects } = fixture(t);
  git("config", "status.showUntrackedFiles", "no");
  writeFileSync(join(source, "unexpected"), "fixture");
  rejects("dirty-selected-source");
});

test("a caller checkout cannot supersede the explicitly selected source", t => {
  const { git, root, source, rejects } = fixture(t);
  const clean = join(root, "clean");
  git("worktree", "add", "-q", "--detach", clean);
  writeFileSync(join(source, "unexpected"), "fixture");
  rejects("dirty-selected-source", source, [], { GIT_DIR: join(clean, ".git"), GIT_WORK_TREE: clean });
});

test("missing installation targets are ambiguous even when the link exists", t => {
  const { installed, rejects } = fixture(t);
  symlinkSync("no-longer-present", installed);
  rejects("ambiguous-installed-source");
});

test("duplicate singleton options are rejected instead of selecting the final value", t => {
  const { source, installed, revision, rejects } = fixture(t);
  for (const pair of [["--source-root", source], ["--installed-link", installed], ["--expected-revision", revision]]) {
    rejects("invalid-arguments", source, pair);
  }
});

test("detached worktrees and relative links preserve the exact verified root", t => {
  const { git, root, installed, revision, probe } = fixture(t);
  const linked = join(root, "linked checkout ");
  git("worktree", "add", "-q", "--detach", linked);
  symlinkSync("linked checkout ", installed);
  const { status, output } = probe(installed);
  assert.equal(status, 0);
  assert.equal(output.sourceRoot, linked);
  assert.equal(output.remoteMainRevision, revision);
  assert.equal(output.actualRevision, revision);
  assert.equal(output.installedLinkState, "selected-source");
  assert.equal(output.dirty, false);
});
