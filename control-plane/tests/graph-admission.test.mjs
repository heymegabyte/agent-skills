import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdtemp, readFile, realpath, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { consumeGraphAdmission, publishGraphAdmission, withGraphAdmission } from "../openclaw-fleet/graph-admission.mjs";

async function fixture(t) {
  const root = await mkdtemp(join(await realpath(tmpdir()), "admit-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const runId = randomUUID();
  const statePath = join(root, "state.json");
  await writeFile(statePath, "{}");
  const record = {
    runId, sessionKey: "agent:test:graph", checkout: root, statePath, taskId: "task", repoId: "owner/repo",
    durableRunId: "run", attempt: 1, dispatchId: "dispatch", leaseId: "lease", checkpointId: "checkpoint",
    expiresAt: new Date(Date.now() + 60000).toISOString(),
  };
  const options = {
    runId, sessionKey: record.sessionKey, stateRoot: root, admissionRoot: root, socketRoot: root,
    graphBinary: "/fixture/graph", validator: join(root, "validator.mjs"),
  };
  const binding = {
    node: process.execPath, binary: options.graphBinary, statePath, checkout: root,
    taskId: record.taskId, checkpointId: record.checkpointId, repoId: record.repoId,
  };
  const respond = raw => writeFile(options.validator, "process.stdout.write(" + JSON.stringify(raw) + ");");
  await respond(JSON.stringify(binding));
  const file = join(root, runId);
  return { root, record, options, binding, respond, path: file + ".json", marker: file + ".consumed" };
}

test("admission rejects blank identities and coerced expiry values", async t => {
  const { root, record, path } = await fixture(t);
  for (const patch of [{ taskId: " " }, { sessionKey: " " }, { expiresAt: [record.expiresAt] }]) {
    await assert.rejects(publishGraphAdmission(root, { ...record, ...patch }), /identity or expiry/);
    assert.equal(existsSync(path), false);
  }
});

test("linked admissions cannot authorize a launch", async t => {
  const { root, record, options, path, marker } = await fixture(t);
  const target = join(root, "target");
  await writeFile(target, JSON.stringify(record));
  await symlink(target, path);
  await assert.rejects(consumeGraphAdmission(options));
  assert.equal(existsSync(marker), false);
});

test("invalid UTF-8 and overflow are refused while the exact byte limit works", async t => {
  const { record, options, path, marker } = await fixture(t);
  const prefix = JSON.stringify(record).slice(0, -1) + ',"extra":"';
  await writeFile(path, Buffer.concat([Buffer.from(prefix), Buffer.from([255]), Buffer.from('"}')]));
  await assert.rejects(consumeGraphAdmission(options));
  await writeFile(path, JSON.stringify(record).padEnd(16385));
  await assert.rejects(consumeGraphAdmission(options), /byte limit/);
  assert.equal(existsSync(marker), false);
  await writeFile(path, JSON.stringify(record).padEnd(16384));
  await consumeGraphAdmission(options);
  assert.ok(existsSync(marker));
});

test("invalid validator output preserves the claim for one corrected consumer", async t => {
  const { root, record, binding, respond, options, marker } = await fixture(t);
  await publishGraphAdmission(root, record);
  for (const reply of ["{", "null", ...Object.keys(binding).map(key => JSON.stringify({ ...binding, [key]: "wrong" }))]) {
    await respond(reply);
    await assert.rejects(consumeGraphAdmission(options), /binding/);
    assert.equal(existsSync(marker), false);
  }
  await respond(JSON.stringify(binding));
  const claims = await Promise.allSettled([consumeGraphAdmission(options), consumeGraphAdmission(options)]);
  assert.equal(claims.filter(result => result.status === "fulfilled").length, 1);
  assert.equal(claims.find(result => result.status === "rejected").reason.code, "EEXIST");
});

test("failed launch keeps its marker, clears the endpoint and publishes an indeterminate receipt", async t => {
  const { root, record, options, marker } = await fixture(t);
  await publishGraphAdmission(root, record);
  await writeFile(join(root, "context-graph-mcp.ts"), 'process.send("graph-ready"); setInterval(() => {}, 1000);');
  let mount;
  await assert.rejects(withGraphAdmission(options, async ({ endpoint }) => {
    mount = endpoint;
    throw new Error("fixture failure");
  }), /fixture failure/);
  assert.ok(mount && !existsSync(mount));
  assert.ok(existsSync(marker));
  const receipt = JSON.parse(await readFile(join(root, record.runId + ".terminal.json"), "utf8"));
  assert.equal(receipt.checkpointId, record.checkpointId);
  assert.equal(receipt.exitCode, null);
});
