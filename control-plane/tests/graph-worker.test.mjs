import assert from "node:assert/strict";
import { appendFile, chmod, mkdir, mkdtemp, open, readFile, readdir, realpath, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { once } from "node:events";
import { test } from "node:test";
import { createGraphWorker } from "../openclaw-fleet/graph-worker.mjs";

test("Claude graph worker stages only its private router credential and removes its home", async () => {
  const root = await mkdtemp(join(await realpath(tmpdir()), "graph-worker-"));
  const at = (...parts) => join(root, ...parts);
  const relay = createServer();
  try {
    for (const dir of ["work", "endpoint", "runtime", "logs", "secrets",
      "profile/.local/bin", "profile/.local/share/fleet-context/claude"]) {
      await mkdir(at(dir), { recursive: true, mode: 0o700 });
    }
    for (const name of ["cr", "claude", "rtk"]) {
      await writeFile(at("profile/.local/bin", name), "#!/bin/sh\n", { mode: 0o700 });
    }
    await writeFile(at("profile/.local/share/fleet-context/claude/server.mjs"), "// fixture");
    const credential = at("secrets/key");
    await writeFile(credential, "fixture-private-key\n", { mode: 0o600 });
    relay.listen(at("relay"));
    await once(relay, "listening");
    const bubblewrap = at("bwrap");
    await writeFile(bubblewrap, `#!${process.execPath}
const assert = require("node:assert/strict");
const { readFileSync, statSync } = require("node:fs");
const args = process.argv.slice(2);
const env = Object.fromEntries(args.flatMap((arg, i) => arg === "--setenv" ? [[args[i + 1], args[i + 2]]] : []));
const config = env.CR_HOME + "/config.json";
const account = JSON.parse(readFileSync(config, "utf8")).accounts;
assert.equal(statSync(config).mode & 0o777, 0o600);
assert.deepEqual(account, [{ name: "deepseek", kind: "backend", provider: "claude", enabled: true,
  baseUrl: "https://api.deepseek.com/anthropic", model: "deepseek-chat", apiKey: "fixture-private-key" }]);
assert.ok(args.includes("--unshare-all"));
assert.ok(args.includes("--clearenv"));
assert.ok(args.includes("/provider-egress.sock"));
assert.ok(!args.some((arg) => arg.includes("fixture-private-key") || arg === ${JSON.stringify(credential)}));
assert.equal(env.EMDASH_CONTEXT_GRAPH_SOCKET, "/graph/graph.sock");
assert.equal(env.EMDASH_RTK_ENABLE, "1");
assert.ok(env.EMDASH_CLAUDE_CONTEXT_SERVER.startsWith(env.HOME + "/"));
assert.deepEqual(args.slice(-2), ["--provider-model", "claude-deepseek"]);
readFileSync(0);
process.stdout.write(JSON.stringify({ result: "fixture result" }));
`, { mode: 0o700 });
    const config = {
      bubblewrap, runtimeRoot: at("runtime"), profileRoot: at("profile"),
      protectedRoots: [at("secrets")], providerSocket: at("relay"),
      model: "claude-deepseek", deepSeekCredentialFile: credential,
    };
    assert.throws(() => createGraphWorker({ ...config, deepSeekCredentialFile: undefined }));
    assert.throws(() => createGraphWorker({ ...config, liteLlmCredentialFile: credential }));
    assert.throws(() => createGraphWorker({ ...config, subscriptionAuthFile: credential }));
    const run = createGraphWorker(config);
    const input = (runId) => ({
      checkout: at("work"), endpoint: at("endpoint"), prompt: "fixture", runId,
      logDir: at("logs", runId), deadlineEpoch: Date.now() / 1000 + 30, assertCurrent() {},
    });
    assert.deepEqual(await run(input("success")), { exitCode: 0, result: "fixture result" });
    assert.deepEqual(await readdir(at("logs/success")), []);
    await chmod(credential, 0o644);
    await assert.rejects(run(input("refused")), /private credential file/);
    assert.deepEqual(await readdir(at("logs/refused")), []);
    assert.equal(await readFile(credential, "utf8"), "fixture-private-key\n");
  } finally {
    relay.close();
    await rm(root, { recursive: true, force: true });
  }
});

test("Codex graph worker enables accounting only when its profile contains executable RTK", async () => {
  const root = await mkdtemp(join(await realpath(tmpdir()), "graph-codex-"));
  const at = (...parts) => join(root, ...parts);
  try {
    for (const dir of ["work", "endpoint", "runtime", "logs", "profile/.local/bin"]) {
      await mkdir(at(dir), { recursive: true, mode: 0o700 });
    }
    const bubblewrap = at("bwrap");
    await writeFile(bubblewrap, `#!${process.execPath}
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const args = process.argv.slice(2);
const env = Object.fromEntries(args.flatMap((arg, i) => arg === "--setenv" ? [[args[i + 1], args[i + 2]]] : []));
assert.ok(args.includes("--clearenv"));
assert.ok(args.includes("--unshare-all"));
assert.deepEqual(Object.keys(env).filter(key => key.startsWith("LANGFUSE_")), []);
assert.equal(env.EMDASH_RTK_ENABLE, env.AI_RUN_ID === "with-rtk" ? "1" : undefined);
readFileSync(0);
process.stdout.write(JSON.stringify({ result: "fixture result" }));
`, { mode: 0o700 });
    const run = createGraphWorker({
      bubblewrap, runtimeRoot: at("runtime"), profileRoot: at("profile"), protectedRoots: [],
    });
    const input = (runId) => ({
      checkout: at("work"), endpoint: at("endpoint"), prompt: "fixture", runId,
      logDir: at("logs", runId), deadlineEpoch: Date.now() / 1000 + 30, assertCurrent() {},
    });
    assert.equal((await run(input("without-rtk"))).exitCode, 0);
    await writeFile(at("profile/.local/bin/rtk"), "#!/bin/sh\n", { mode: 0o700 });
    assert.equal((await run(input("with-rtk"))).exitCode, 0);
    await rm(at("profile/.local/bin/rtk"));
    await mkdir(at("profile/.local/bin/rtk"));
    assert.equal((await run(input("directory-rtk"))).exitCode, 0);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

async function launchFixture(t) {
  const root = await mkdtemp(join(await realpath(tmpdir()), "graph-launch-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const at = (...parts) => join(root, ...parts);
  for (const dir of ["work", "endpoint", "runtime", "logs", "profile/.codex", "secrets"]) {
    await mkdir(at(dir), { recursive: true, mode: 0o700 });
  }
  const bubblewrap = at("bwrap");
  await writeFile(bubblewrap, `#!${process.execPath}
const fs = require("node:fs");
fs.readFileSync(0);
fs.writeFileSync(${JSON.stringify(at("launched"))}, "yes");
const id = process.argv[process.argv.indexOf("AI_RUN_ID") + 1];
const replies = { absent: {}, blank: { result: "  " }, numeric: { result: 5 } };
process.stdout.write(JSON.stringify(replies[id] ?? { result: "ok" }));
`, { mode: 0o700 });
  const run = createGraphWorker({
    bubblewrap, runtimeRoot: at("runtime"), profileRoot: at("profile"), protectedRoots: [],
    subscriptionAuthFile: at("secrets/auth"),
  });
  const auth = '{"auth_mode":"chatgpt"}';
  await writeFile(at("secrets/auth"), auth, { mode: 0o600 });
  return { at, auth, launch: (runId, overrides = {}) => run({
    checkout: at("work"), endpoint: at("endpoint"), prompt: "fixture", runId,
    logDir: at("logs", runId), deadlineEpoch: Date.now() / 1000 + 30, assertCurrent() {}, ...overrides,
  }) };
}

test("graph worker rejects incomplete fleet results before returning exit zero", async (t) => {
  const { at, launch } = await launchFixture(t);
  for (const id of ["absent", "blank", "numeric"]) {
    await assert.rejects(launch(id), /invalid fleet output/);
    assert.deepEqual(await readdir(at("logs", id)), []);
  }
});

test("graph worker refuses invalid deadlines before launching", async (t) => {
  const { at, launch } = await launchFixture(t);
  for (const [index, deadlineEpoch] of [NaN, Infinity, 0, Date.now() / 1000 + 3_000_000].entries()) {
    await assert.rejects(launch(String(index), { deadlineEpoch }), /deadline/);
  }
  await assert.rejects(readFile(at("launched")), { code: "ENOENT" });
});

test("graph worker rejects malformed UTF-8 in otherwise valid credential JSON", async (t) => {
  const { at, launch } = await launchFixture(t);
  await writeFile(at("secrets/auth"), Buffer.concat([
    Buffer.from('{"auth_mode":"chatgpt","extra":"'), Buffer.from([0xff]), Buffer.from('"}'),
  ]));
  await assert.rejects(launch("invalid"), /credential/);
  assert.deepEqual(await readdir(at("logs/invalid")), []);
  await assert.rejects(readFile(at("launched")), { code: "ENOENT" });
});

test("graph worker accepts exactly 64 KiB but refuses credential growth after stat", async (t) => {
  const { at, auth, launch } = await launchFixture(t);
  const file = at("secrets/auth");
  await writeFile(file, auth.padEnd(65536));
  assert.equal((await launch("limit")).exitCode, 0);
  const handle = await open(file);
  const info = await handle.stat();
  const prototype = Object.getPrototypeOf(handle);
  await handle.close();
  const stat = prototype.stat;
  t.mock.method(prototype, "stat", async function (...args) {
    const current = await stat.apply(this, args);
    if (current.dev === info.dev && current.ino === info.ino) await appendFile(file, " ");
    return current;
  });
  await assert.rejects(launch("changed"), /credential/);
  assert.deepEqual(await readdir(at("logs/changed")), []);
});
