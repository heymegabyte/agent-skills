import { execFileSync, spawn } from "node:child_process";
import assert from "node:assert/strict";
import { once } from "node:events";
import fs from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { compactTelemetrySpools, flushAndArchiveTelemetrySpools } from "../bin/lib/sovereign-8-pillar-agent-telemetry.ts";

const archived = '{"run":1}\n';
const pending = '{"run":2}\n';

for (const boundary of ["archive read", "staged write", "publication"]) {
  test(`RTK telemetry preserves inputs after a failed ${boundary}`, () => {
    const directory = fs.mkdtempSync(join(tmpdir(), "rtk-telemetry-test-"));
    const archive = join(directory, "telemetry-spool-archive.jsonl");
    const spool = join(directory, "langfuse-spool.jsonl");
    const { readFileSync, writeFileSync, renameSync } = fs;
    const injectedError = new Error(`injected failure at ${boundary}`);

    function restoreFilesystem() {
      Object.assign(fs, { readFileSync, writeFileSync, renameSync });
      syncBuiltinESMExports();
    }

    try {
      writeFileSync(archive, archived, { mode: 0o600 });
      writeFileSync(spool, pending, { mode: 0o600 });
      if (boundary === "archive read") {
        fs.readFileSync = (file, ...args) => {
          if (file === archive) throw injectedError;
          return readFileSync(file, ...args);
        };
      } else if (boundary === "staged write") {
        fs.writeFileSync = (file, ...args) => {
          if (String(file).endsWith("/archive.jsonl")) {
            writeFileSync(file, "partial", { mode: 0o600 });
            throw injectedError;
          }
          return writeFileSync(file, ...args);
        };
      } else {
        fs.renameSync = (source, target) => {
          if (target === archive) throw injectedError;
          return renameSync(source, target);
        };
      }
      syncBuiltinESMExports();

      assert.throws(() => flushAndArchiveTelemetrySpools(directory), (error) => error === injectedError);
      restoreFilesystem();
      assert.equal(readFileSync(archive, "utf8"), archived);
      assert.equal(readFileSync(spool, "utf8"), pending);
      assert.deepEqual(fs.readdirSync(directory).sort(), [
        ".telemetry-maintenance.sqlite",
        "langfuse-spool.jsonl",
        "telemetry-spool-archive.jsonl",
      ]);
      assert.equal(flushAndArchiveTelemetrySpools(directory).flushedLangfuseLines, 1);
      assert.equal(readFileSync(archive, "utf8"), archived + pending);
      assert.equal(readFileSync(spool, "utf8"), "");
      assert.equal(fs.statSync(archive).mode & 0o777, 0o600);
    } finally {
      restoreFilesystem();
      fs.rmSync(directory, { recursive: true, force: true });
    }
  });
}

test("legacy telemetry import preserves source evidence and is idempotent", async () => {
  const { importLegacyTelemetrySnapshot, readTelemetryReceipts } =
    await import("../control-plane/rtk-telemetry-journal.mjs");
  const directory = fs.mkdtempSync(join(tmpdir(), "rtk-telemetry-import-"));
  const snapshot = join(directory, "snapshot");
  const destination = join(directory, "destination");
  fs.mkdirSync(snapshot, { mode: 0o700 });
  fs.mkdirSync(destination, { mode: 0o700 });
  const archive = join(snapshot, "telemetry-spool-archive.jsonl");
  const spool = join(snapshot, "telemetry-8pillar-spool.jsonl");
  const archiveText = [
    { timestamp: "2026-12-01T01:00:00Z", runId: "fixture", events: ["private"], failures: ["private"] },
    { timestamp: "2026-12-01T01:02:00Z", pillars: {} },
  ].map(JSON.stringify).join("\n") + "\n";
  const spoolText = '{"timestamp":"2026-12-01T01:01:00Z","id":"pending"}\n';
  try {
    fs.writeFileSync(archive, archiveText, { mode: 0o600 });
    fs.writeFileSync(spool, "malformed\n", { mode: 0o600 });
    assert.throws(() => importLegacyTelemetrySnapshot(destination, snapshot), /Invalid legacy telemetry record/);
    assert.deepEqual(readTelemetryReceipts(destination), []);
    fs.writeFileSync(spool, spoolText);
    assert.deepEqual(importLegacyTelemetrySnapshot(destination, snapshot), { imported: 3, alreadyImported: false });
    const records = readTelemetryReceipts(destination);
    assert.deepEqual(records.map(({ stream }) => stream), ["langfuse", "eight-pillar", "eight-pillar"]);
    assert.equal(JSON.parse(records[1].payload).id, "pending");
    assert.doesNotMatch(records[0].payload, /private/);
    assert.deepEqual(importLegacyTelemetrySnapshot(destination, snapshot), { imported: 0, alreadyImported: true });
    assert.deepEqual(readTelemetryReceipts(destination), records);
    assert.equal(fs.readFileSync(archive, "utf8"), archiveText);
    assert.equal(fs.readFileSync(spool, "utf8"), spoolText);
    fs.appendFileSync(spool, '{"id":"changed"}\n');
    assert.throws(() => importLegacyTelemetrySnapshot(destination, snapshot), /differs/);
    assert.deepEqual(readTelemetryReceipts(destination), records);
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});


test("fleet telemetry status reports both backends without disclosing payloads", async () => {
  const { appendTelemetryReceipt, telemetryJournalStatus } =
    await import("../control-plane/rtk-telemetry-journal.mjs");
  const directory = fs.mkdtempSync(join(tmpdir(), "rtk-telemetry-status-"));
  const logs = join(directory, ".agentskills", "logs");
  const journal = join(logs, "rtk-telemetry.sqlite");
  try {
    fs.mkdirSync(logs, { recursive: true, mode: 0o700 });
    assert.equal(telemetryJournalStatus(logs).state, "absent");
    assert.equal(fs.existsSync(journal), false);
    fs.writeFileSync(join(logs, "langfuse-spool.jsonl"), '{"trace":"private-legacy"}\n');
    appendTelemetryReceipt(logs, "langfuse", { trace: "private-journal" });
    appendTelemetryReceipt(logs, "eight-pillar", { trace: "private-journal" });
    const result = execFileSync(process.execPath, [
      "--experimental-strip-types", "control-plane/fleet-control.ts", "telemetry-status",
    ], { env: { ...process.env, HOME: directory }, encoding: "utf8" });
    assert.doesNotMatch(result, /private-(legacy|journal)/);
    const status = JSON.parse(result);
    assert.equal(status.langfuseSpooledTraces, 1);
    assert.equal(status.eightPillarSpooledEvents, 0);
    assert.deepEqual(status.telemetryJournal, {
      state: "available", counts: { langfuse: 1, "eight-pillar": 1 }, legacySnapshotImported: false,
    });
    fs.chmodSync(journal, 0o644);
    assert.deepEqual(telemetryJournalStatus(logs), { state: "unavailable" });
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

test("journal retains concurrent pairs and rolls back a killed writer", { timeout: 15000 }, async () => {
  const moduleURL = new URL("../control-plane/rtk-telemetry-journal.mjs", import.meta.url).href;
  const { appendTelemetryReceipts, readTelemetryReceipts } = await import(moduleURL);
  const directory = fs.mkdtempSync(join(tmpdir(), "rtk-telemetry-concurrency-"));
  const children = new Set();

  function start(script, ...args) {
    const child = spawn(process.execPath, ["--input-type=module", "-e", script, ...args], {
      stdio: ["ignore", "pipe", "inherit"],
    });
    children.add(child);
    child.once("close", () => children.delete(child));
    return child;
  }

  try {
    const appendPair = `
      import { appendTelemetryReceipts } from ${JSON.stringify(moduleURL)};
      const [directory, id] = process.argv.slice(1);
      appendTelemetryReceipts(directory, [
        { stream: "langfuse", receipt: { id } },
        { stream: "eight-pillar", receipt: { id } },
      ]);
    `;
    const outcomes = await Promise.all(
      Array.from({ length: 30 }, (_, id) => once(start(appendPair, directory, String(id)), "close")),
    );
    assert.deepEqual(outcomes, Array.from({ length: 30 }, () => [0, null]));
    const initial = readTelemetryReceipts(directory);
    assert.equal(initial.length, 60);
    const ids = new Set();
    for (let index = 0; index < initial.length; index += 2) {
      const [first, second] = initial.slice(index, index + 2);
      assert.equal(first.stream, "langfuse");
      assert.equal(second.stream, "eight-pillar");
      assert.equal(first.payload, second.payload);
      ids.add(JSON.parse(first.payload).id);
    }
    assert.equal(ids.size, 30);

    const interruptibleWriter = start(`
      import { DatabaseSync } from "node:sqlite";
      const db = new DatabaseSync(process.argv[1]);
      db.exec("BEGIN IMMEDIATE");
      db.prepare("INSERT INTO receipts (stream, payload) VALUES (?, ?)").run("langfuse", '{"id":"interrupted"}');
      db.exec("DELETE FROM receipts WHERE sequence = 1");
      process.stdout.write("ready");
      setInterval(() => {}, 1000);
    `, join(directory, "rtk-telemetry.sqlite"));
    const closed = once(interruptibleWriter, "close");
    const ready = await Promise.race([
      once(interruptibleWriter.stdout, "data").then(([data]) => data.toString()),
      closed.then(() => "exited before starting transaction"),
    ]);
    assert.equal(ready, "ready");
    interruptibleWriter.kill("SIGKILL");
    assert.deepEqual(await closed, [null, "SIGKILL"]);
    assert.deepEqual(readTelemetryReceipts(directory), initial);
    appendTelemetryReceipts(directory, Array.from({ length: 510 }, (_, id) => ({
      stream: "langfuse", receipt: { id },
    })));
    assert.deepEqual(readTelemetryReceipts(directory).map(({ payload }) => JSON.parse(payload).id),
      Array.from({ length: 500 }, (_, id) => id + 10));
  } finally {
    await Promise.all([...children].map((child) => {
      const stopped = once(child, "close");
      child.kill("SIGKILL");
      return stopped;
    }));
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

test("legacy rotation preserves a late append after journal publication", async () => {
  const { appendTelemetryReceipt } = await import("../control-plane/rtk-telemetry-journal.mjs");
  const directory = fs.mkdtempSync(join(tmpdir(), "rtk-telemetry-cutover-"));
  const logs = join(directory, ".agentskills", "logs");
  const archive = join(logs, "telemetry-spool-archive.jsonl");
  const active = join(logs, "langfuse-spool.jsonl");
  try {
    fs.mkdirSync(logs, { recursive: true });
    fs.writeFileSync(archive, archived, { mode: 0o600 });
    appendTelemetryReceipt(logs, "langfuse", { run: "journal" });
    fs.writeFileSync(active, pending + pending, { mode: 0o600 });
    fs.utimesSync(active, 1, 1);
    fs.utimesSync(archive, 1, 1);
    assert.equal(flushAndArchiveTelemetrySpools(logs).flushedLangfuseLines, 0);
    assert.equal(compactTelemetrySpools(directory, 1).langfuseLinesAfter, 2);
    assert.equal(fs.statSync(active).mtimeMs, 1000);
    assert.equal(fs.statSync(archive).mtimeMs, 1000);
    assert.equal(fs.readFileSync(active, "utf8"), pending + pending);
    assert.equal(fs.readFileSync(archive, "utf8"), archived);
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

test("retention evicts an entire gateway trace pair at the cutoff", async () => {
  const { appendTelemetryReceipts, readTelemetryReceipts } =
    await import("../control-plane/rtk-telemetry-journal.mjs");
  const directory = fs.mkdtempSync(join(tmpdir(), "rtk-telemetry-pair-cutoff-"));
  try {
    appendTelemetryReceipts(directory, [
      { stream: "langfuse", receipt: { traceId: "gateway-pair" } },
      { stream: "eight-pillar", receipt: { traceId: "gateway-pair" } },
    ]);
    appendTelemetryReceipts(directory, Array.from({ length: 498 }, (_, id) => ({
      stream: "langfuse", receipt: { id },
    })));
    assert.equal(readTelemetryReceipts(directory).length, 500);
    appendTelemetryReceipts(directory, [{ stream: "langfuse", receipt: { id: 498 } }]);
    assert.deepEqual(
      readTelemetryReceipts(directory).map(({ payload }) => JSON.parse(payload).id),
      Array.from({ length: 499 }, (_, id) => id),
    );
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

test("final JSONL reconciliation imports only the late append, exactly once", async () => {
  const { appendTelemetryReceipt, importLegacyTelemetrySnapshot, importLegacyTelemetryTail,
    readTelemetryReceipts } = await import("../control-plane/rtk-telemetry-journal.mjs");
  const directory = fs.mkdtempSync(join(tmpdir(), "rtk-telemetry-tail-"));
  const baseline = join(directory, "initial");
  const final = join(directory, "final");
  const logs = join(directory, "logs");
  const source = "langfuse-spool.jsonl";
  const archive = "telemetry-spool-archive.jsonl";
  const late = '{"runId":"late","events":["private"]}\n';
  try {
    for (const path of [baseline, final, logs]) fs.mkdirSync(path, { mode: 0o700 });
    for (const path of [baseline, final]) {
      fs.writeFileSync(join(path, source), pending, { mode: 0o600 });
      fs.writeFileSync(join(path, archive), archived, { mode: 0o600 });
    }
    assert.equal(importLegacyTelemetrySnapshot(logs, baseline).imported, 2);
    appendTelemetryReceipt(logs, "langfuse", { runId: "post-cutover" });
    const before = readTelemetryReceipts(logs);
    fs.appendFileSync(join(final, source), late.trimEnd());
    assert.throws(() => importLegacyTelemetryTail(logs, baseline, final), /incomplete line/);
    fs.writeFileSync(join(final, source), late);
    assert.throws(() => importLegacyTelemetryTail(logs, baseline, final), /baseline changed/);
    assert.deepEqual(readTelemetryReceipts(logs), before);
    fs.writeFileSync(join(final, source), pending + late);
    assert.deepEqual(importLegacyTelemetryTail(logs, baseline, final), { imported: 1, alreadyImported: false });
    const after = readTelemetryReceipts(logs);
    assert.deepEqual(after.slice(0, -1), before);
    assert.deepEqual(JSON.parse(after.at(-1).payload), { runId: "late" });
    assert.deepEqual(importLegacyTelemetryTail(logs, baseline, final), { imported: 0, alreadyImported: true });
    assert.equal(fs.readFileSync(join(final, source), "utf8"), pending + late);
    fs.appendFileSync(join(final, source), '{"runId":"new"}\n');
    assert.throws(() => importLegacyTelemetryTail(logs, baseline, final), /already finalized/);
    assert.deepEqual(readTelemetryReceipts(logs), after);
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

function legacyFixture(t) {
  const home = fs.mkdtempSync(join(tmpdir(), "spool-maintenance-"));
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));
  const logs = join(home, ".agentskills", "logs");
  fs.mkdirSync(logs, { recursive: true });
  const spool = join(logs, "langfuse-spool.jsonl");
  const pillar = join(logs, "telemetry-8pillar-spool.jsonl");
  const archive = join(logs, "telemetry-spool-archive.jsonl");
  fs.writeFileSync(spool, archived + pending, { mode: 0o600 });
  return { home, logs, spool, pillar, archive };
}

test("reject invalid retention before modifying storage", (t) => {
  const { home, logs, spool, archive } = legacyFixture(t);
  for (const value of [0, -1, 0.5, NaN, Infinity, 2 ** 53]) {
    assert.throws(() => compactTelemetrySpools(home, value), RangeError);
    assert.throws(() => flushAndArchiveTelemetrySpools(logs, value), RangeError);
  }
  assert.equal(fs.readFileSync(spool, "utf8"), archived + pending);
  assert.equal(fs.existsSync(archive), false);
});

test("archive preserves late appends and a previously absent spool", (t) => {
  const { logs, spool, pillar, archive } = legacyFixture(t);
  const rename = fs.renameSync;
  fs.renameSync = (from, to) => {
    rename(from, to);
    if (to === archive) {
      fs.appendFileSync(spool, pending);
      fs.appendFileSync(pillar, archived);
    }
  };
  syncBuiltinESMExports();
  try {
    flushAndArchiveTelemetrySpools(logs);
    assert.equal(fs.readFileSync(archive, "utf8"), archived + pending);
    assert.equal(fs.readFileSync(spool, "utf8"), pending);
    assert.equal(fs.readFileSync(pillar, "utf8"), archived);
  } finally {
    fs.renameSync = rename;
    syncBuiltinESMExports();
  }
});

test("failed compaction surfaces the failure and retains original bytes", (t) => {
  const { home, spool } = legacyFixture(t);
  const rename = fs.renameSync;
  fs.renameSync = (from, to) => {
    if (to === spool) throw new Error("publication refused");
    rename(from, to);
  };
  syncBuiltinESMExports();
  try {
    assert.throws(() => compactTelemetrySpools(home, 1), /publication refused/);
    assert.equal(fs.readFileSync(spool, "utf8"), archived + pending);
  } finally {
    fs.renameSync = rename;
    syncBuiltinESMExports();
  }
  assert.equal(compactTelemetrySpools(home, 1).langfuseLinesAfter, 1);
  assert.equal(fs.readFileSync(spool, "utf8"), pending);
  assert.equal(fs.statSync(spool).mode & 0o777, 0o600);
});

test("a process holding the maintenance lock excludes writers until exit", {timeout: 10000}, async (t) => {
  const { logs, spool } = legacyFixture(t);
  const moduleUrl = new URL("../control-plane/rtk-telemetry-journal.mjs", import.meta.url).href;
  const holder = spawn(process.execPath, ["--input-type=module", "-e", `
    import { withTelemetryLock } from ${JSON.stringify(moduleUrl)};
    import { writeSync } from "node:fs";
    withTelemetryLock(process.argv[1], () => {
      writeSync(1, "ready");
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 8000);
    });
  `, logs], { stdio: ["ignore","pipe","inherit"] });
  t.after(() => { if (holder.exitCode === null && holder.signalCode === null) holder.kill(); });
  const closed = once(holder, "close");
  assert.equal(await Promise.race([once(holder.stdout, "data").then(([data]) => String(data)), closed]), "ready");
  assert.equal(fs.statSync(join(logs, ".telemetry-maintenance.sqlite")).mode & 0o777, 0o600);
  const { appendLegacyTelemetry, appendTelemetryReceipt } = await import(moduleUrl);
  const entries = [{stream:"langfuse",receipt:{run:3}}];
  assert.throws(() => appendLegacyTelemetry(logs, entries), /locked/);
  assert.throws(() => appendTelemetryReceipt(logs, "langfuse", {run:4}), /locked/);
  assert.equal(fs.existsSync(join(logs, "rtk-telemetry.sqlite")), false);
  assert.equal(fs.readFileSync(spool,"utf8"), archived + pending);
  holder.kill("SIGKILL");
  assert.deepEqual(await closed, [null,"SIGKILL"]);
  appendLegacyTelemetry(logs,entries);
  assert.equal(fs.readFileSync(spool,"utf8"), archived + pending + '{"run":3}\n');
  appendTelemetryReceipt(logs,"langfuse",{run:4});
  assert.equal(flushAndArchiveTelemetrySpools(logs).flushedLangfuseLines,0);
});

test("compaction retains a late legacy suffix in its reported count", (t) => {
  const { home, spool } = legacyFixture(t);
  const write = fs.writeFileSync;
  fs.writeFileSync = (file, ...args) => {
    write(file, ...args);
    if (String(file).endsWith("/archive.jsonl")) write(spool, archived, { flag: "a" });
  };
  syncBuiltinESMExports();
  try {
    assert.equal(compactTelemetrySpools(home, 1).langfuseLinesAfter, 2);
    assert.equal(fs.readFileSync(spool, "utf8"), pending + archived);
  } finally {
    fs.writeFileSync = write;
    syncBuiltinESMExports();
  }
});

for (const issue of ["missing directory", "directory symlink", "hard link", "invalid UTF-8"]) {
  test(`snapshot migration rejects ${issue} before opening the journal`, async (t) => {
    const { importLegacyTelemetrySnapshot, telemetryJournalStatus } =
      await import("../control-plane/rtk-telemetry-journal.mjs");
    const root = fs.mkdtempSync(join(tmpdir(), "rtk-invalid-snapshot-"));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    const snapshot = join(root, "snapshot");
    const file = join(snapshot, "langfuse-spool.jsonl");
    const alternate = join(root, "alternate");
    fs.mkdirSync(snapshot, { mode: 0o700 });
    fs.writeFileSync(file, pending, { mode: 0o600 });
    if (issue === "directory symlink") fs.symlinkSync(snapshot, alternate);
    if (issue === "hard link") fs.linkSync(file, alternate);
    if (issue === "invalid UTF-8") fs.writeFileSync(file, Buffer.from('{"id":"\xff"}\n', "latin1"));
    const source = issue.includes("directory") ? alternate : snapshot;
    assert.throws(() => importLegacyTelemetrySnapshot(root, source));
    assert.equal(telemetryJournalStatus(root).state, "absent");
    if (issue === "hard link") fs.unlinkSync(alternate);
    fs.writeFileSync(file, pending);
    assert.equal(importLegacyTelemetrySnapshot(root, snapshot).imported, 1);
  });
}

for (const phase of ["snapshot", "tail"]) {
  test(`legacy ${phase} retention never splits an adjacent trace pair`, async (t) => {
    const { importLegacyTelemetrySnapshot, importLegacyTelemetryTail, readTelemetryReceipts } =
      await import("../control-plane/rtk-telemetry-journal.mjs");
    const root = fs.mkdtempSync(join(tmpdir(), "rtk-import-cutoff-"));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    const initial = join(root, "initial");
    const source = join(root, "source");
    for (const dir of [initial, source]) fs.mkdirSync(dir, { mode: 0o700 });
    const time = (n) => new Date(1700000000000 + n).toISOString();
    const rows = [{ traceId: "pair", timestamp: time(0) },
      ...Array.from({ length: 499 }, (_, id) => ({ id, timestamp: time(id + 2) }))];
    fs.writeFileSync(join(source, "langfuse-spool.jsonl"), rows.map(JSON.stringify).join("\n") + "\n", { mode: 0o600 });
    fs.writeFileSync(join(source, "telemetry-8pillar-spool.jsonl"),
      JSON.stringify({ traceId: "pair", timestamp: time(1) }) + "\n", { mode: 0o600 });
    if (phase === "tail") importLegacyTelemetrySnapshot(root, initial);
    const migrate = () => phase === "tail" ? importLegacyTelemetryTail(root, initial, source)
      : importLegacyTelemetrySnapshot(root, source);
    assert.equal(migrate().imported, 499);
    assert.equal(migrate().alreadyImported, true);
    assert.deepEqual(readTelemetryReceipts(root).map(({ payload }) => JSON.parse(payload).id),
      Array.from({ length: 499 }, (_, i) => i));
  });
}

test("a rejected tail can be corrected without duplicating a committed receipt", async (t) => {
  const { importLegacyTelemetrySnapshot, importLegacyTelemetryTail, readTelemetryReceipts } =
    await import("../control-plane/rtk-telemetry-journal.mjs");
  const root = fs.mkdtempSync(join(tmpdir(), "rtk-tail-retry-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const initial = join(root, "initial");
  const final = join(root, "final");
  const name = "langfuse-spool.jsonl";
  for (const dir of [initial, final]) {
    fs.mkdirSync(dir, { mode: 0o700 });
    fs.writeFileSync(join(dir, name), archived, { mode: 0o600 });
  }
  importLegacyTelemetrySnapshot(root, initial);
  const before = readTelemetryReceipts(root);
  fs.appendFileSync(join(final, name), Buffer.from('{"id":"\xff"}\n', "latin1"));
  assert.throws(() => importLegacyTelemetryTail(root, initial, final), /encoding/);
  assert.deepEqual(readTelemetryReceipts(root), before);
  fs.writeFileSync(join(final, name), archived + pending);
  assert.equal(importLegacyTelemetryTail(root, initial, final).imported, 1);
  assert.equal(importLegacyTelemetryTail(root, initial, final).imported, 0);
  assert.deepEqual(readTelemetryReceipts(root).map(({ payload }) => JSON.parse(payload).run), [1, 2]);
});
