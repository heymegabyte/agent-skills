#!/usr/bin/env node
// Disposable-fixture test for bin/change-ownership.ts — proves the atomic one-owner claim.
// Run: node bin/change-ownership.test.mjs   (exit 0 = all pass)
import { mkdtempSync, mkdirSync, rmSync, existsSync, writeFileSync, readFileSync, symlinkSync, lstatSync, renameSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { spawnSync, spawn } from "node:child_process";
import { test } from "node:test";
import assert from "node:assert/strict";

const CLI = join(dirname(fileURLToPath(import.meta.url)), "change-ownership.ts");
const ID = "fixture-change";

test("OpenSpec ownership is exclusive and supports authorized transfer", { timeout: 60_000 }, async (t) => {
  let pass = 0;
  let failc = 0;
  function ok(name, cond) { cond ? (pass++, console.log(`  ok   ${name}`)) : (failc++, console.error(`  FAIL ${name}`)); }

  function newRoot() {
    const root = mkdtempSync(join(tmpdir(), "co-test-"));
    t.after(() => rmSync(root, { recursive: true, force: true }));
    mkdirSync(join(root, "openspec", "changes", ID), { recursive: true });
    writeFileSync(join(root, "openspec", "changes", ID, "proposal.md"), "# fixture\n");
    return root;
  }
  const run = (root, args) => spawnSync(process.execPath, [CLI, ...args, "--root", root], {
    encoding: "utf8", timeout: 15_000,
  });

  // 1. Concurrent claims — EXACTLY ONE wins (the atomicity guarantee).
  await (async () => {
    const root = newRoot();
    const N = 12;
    const kids = Array.from({ length: N }, (_, i) =>
      new Promise((res, reject) => {
        const c = spawn(process.execPath, [CLI, "claim", ID, "--owner", `inst-${i}`, "--root", root], { stdio: "ignore", timeout: 15_000 });
        c.once("error", reject);
        c.on("close", (code) => res(code));
      }),
    );
    const codes = await Promise.all(kids);
    const winners = codes.filter((c) => c === 0).length;
    const refused = codes.filter((c) => c === 3).length;
    ok(`concurrent claims: exactly 1 winner (got ${winners})`, winners === 1);
    ok(`concurrent claims: ${N - 1} refused with exit 3 (got ${refused})`, refused === N - 1);
    const record = JSON.parse(readFileSync(join(root, "openspec", "changes", ID, "owner.json"), "utf8"));
    assert.equal(record.owner, "inst-" + codes.indexOf(0));
    assert.deepEqual(record.handoff, []);
  })();

  // 2. Second (sequential) claim by a different owner is refused (exit 3); state unchanged.
  {
    const root = newRoot();
    ok("first claim succeeds (exit 0)", run(root, ["claim", ID, "--owner", "A"]).status === 0);
    ok("different-owner claim refused (exit 3)", run(root, ["claim", ID, "--owner", "B"]).status === 3);
    ok("same-owner re-claim is idempotent (exit 0)", run(root, ["claim", ID, "--owner", "A"]).status === 0);
    ok("show reports owner A", /owned by A/.test(run(root, ["show", ID]).stdout));
  }

  // 3. Release is owner-gated; transfer ends prior ownership + records handoff.
  {
    const root = newRoot();
    run(root, ["claim", ID, "--owner", "A"]);
    ok("non-owner release refused (exit 4)", run(root, ["release", ID, "--owner", "B"]).status === 4);
    ok("transfer A->B by wrong from refused (exit 4)", run(root, ["transfer", ID, "--from", "X", "--to", "B"]).status === 4);
    ok("transfer A->B succeeds (exit 0)", run(root, ["transfer", ID, "--from", "A", "--to", "B"]).status === 0);
    const show = JSON.parse(run(root, ["show", ID, "--json"]).stdout);
    ok("after transfer owner is B", show.owner.owner === "B");
    assert.deepEqual(show.owner.handoff.map(({ from, to }) => [from, to]), [["A", "B"]]);
    ok("B can now claim-release cycle (release exit 0)", run(root, ["release", ID, "--owner", "B"]).status === 0);
    ok("after release the change is unowned (re-claim exit 0)", run(root, ["claim", ID, "--owner", "C"]).status === 0);
  }

  // 4. Unknown change id → not-found (exit 5).
  {
    const root = newRoot();
    ok("unknown change id → exit 5", run(root, ["claim", "does-not-exist", "--owner", "A"]).status === 5);
  }

  // Inject a partial write or a competing publisher in the child process only.
  for (const mode of ["partial", "race"]) {
    const root = newRoot();
    const path = join(root, "openspec", "changes", ID, "owner.json");
    const rival = JSON.stringify({ changeId: ID, owner: "B", state: "active" });
    const preload = join(root, "inject.mjs");
    writeFileSync(preload, `
      import fs from "node:fs";
      import { syncBuiltinESMExports } from "node:module";
      const write = fs.writeFileSync;
      fs.writeFileSync = (file, data, options) => {
        if (${JSON.stringify(mode)} === "partial") {
          write(file, "{", options);
          throw new Error("simulated short write");
        }
        write(${JSON.stringify(path)}, ${JSON.stringify(rival)}, { flag: "wx" });
        write(file, data, options);
      };
      syncBuiltinESMExports();
    `);
    const inject = () => spawnSync(process.execPath, ["--import", pathToFileURL(preload).href, CLI,
      "claim", ID, "--owner", "A", "--root", root], { encoding: "utf8", timeout: 15_000 });
    const result = inject();
    assert.equal(existsSync(path + ".lock"), false);
    if (mode === "partial") {
      assert.equal(result.status, 1);
      assert.match(result.stderr, /simulated short write/);
      ok("incomplete claim stays private", !existsSync(path));
      ok("retry succeeds", run(root, ["claim", ID, "--owner", "A"]).status === 0);
      assert.equal(inject().status, 0, "an existing claim needs no new record write");
    } else {
      assert.equal(result.status, 3);
      assert.equal(readFileSync(path, "utf8"), rival);
    }
  }

  {
    const root = newRoot();
    const path = join(root, "openspec", "changes", ID, "owner.json");
    const target = join(root, "foreign.json");
    const original = JSON.stringify({ changeId: ID, owner: "A", state: "active" });
    writeFileSync(target, original);
    symlinkSync(target, path);
    for (const args of [["show", ID], ["list"], ["claim", ID, "--owner", "A"], ["release", ID, "--owner", "A"]]) {
      ok("refuse linked owner on " + args[0], run(root, args).status === 1);
    }
    assert.equal(readFileSync(target, "utf8"), original);
    ok("preserve owner link", lstatSync(path, { throwIfNoEntry: false })?.isSymbolicLink());
  }

  for (const segment of ["openspec", "openspec/changes"]) {
    const root = newRoot();
    const dir = join(root, segment);
    renameSync(dir, dir + "-other");
    symlinkSync(dir + "-other", dir, "dir");
    ok("refuse redirected " + segment, run(root, ["claim", ID, "--owner", "A"]).status === 5);
    assert.equal(existsSync(join(root, "openspec", "changes", ID, "owner.json")), false);
  }

  console.log(`\nchange-ownership.test: ${pass} passed, ${failc} failed`);
  assert.equal(failc, 0);
});
