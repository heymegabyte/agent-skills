import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { DESTINATION_CHECK } from "../bin/sync-fleet-harnesses.ts";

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
