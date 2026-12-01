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
