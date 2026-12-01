import { createHash } from "node:crypto";
import { closeSync, existsSync, lstatSync, openSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";

const RETAINED_RECEIPTS = 500;

function openJournal(logsDirectory, { readOnly = false } = {}) {
  const filename = join(logsDirectory, "rtk-telemetry.sqlite");
  if (!readOnly) {
    try {
      closeSync(openSync(filename, "wx", 0o600));
    } catch (error) {
      if (error.code !== "EEXIST") throw error;
    }
  }
  const info = lstatSync(filename);
  if (!info.isFile() || (info.mode & 0o777) !== 0o600) {
    throw new Error("RTK telemetry journal is not a private file");
  }
  const database = new DatabaseSync(filename, { readOnly, timeout: 2000 });
  if (readOnly) return database;
  try {
    database.exec(`
      BEGIN IMMEDIATE;
      CREATE TABLE IF NOT EXISTS receipts (
        sequence INTEGER PRIMARY KEY,
        stream TEXT NOT NULL CHECK (stream IN ('langfuse', 'eight-pillar')),
        payload TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS migrations (source TEXT PRIMARY KEY, digest TEXT NOT NULL);
    `);
    return database;
  } catch (error) {
    database.close();
    throw error;
  }
}

function insertRetainedReceipts(database, rows) {
  const insert = database.prepare("INSERT INTO receipts (stream, payload) VALUES (?, ?)");
  for (const row of rows) insert.run(...row);
  // An adjacent Langfuse/eight-pillar trace pair shares one gateway transaction.
  // If the retention cutoff crosses that pair, evict the remaining row as well.
  database.prepare(`
    WITH cutoff AS MATERIALIZED (
      SELECT MAX(sequence) - ? AS sequence FROM receipts
    ), split_pair AS MATERIALIZED (
      SELECT kept.sequence
      FROM cutoff
      JOIN receipts dropped ON dropped.sequence = cutoff.sequence
      JOIN receipts kept ON kept.sequence = cutoff.sequence + 1
      WHERE dropped.stream = 'langfuse' AND kept.stream = 'eight-pillar'
        AND json_extract(dropped.payload, '$.traceId') = json_extract(kept.payload, '$.traceId')
    )
    DELETE FROM receipts
    WHERE sequence <= COALESCE((SELECT sequence FROM split_pair), (SELECT sequence FROM cutoff))
  `).run(RETAINED_RECEIPTS);
}

export function appendTelemetryReceipt(logsDirectory, stream, receipt) {
  appendTelemetryReceipts(logsDirectory, [{ stream, receipt }]);
}

export function appendTelemetryReceipts(logsDirectory, receipts) {
  const rows = receipts.map(({ stream, receipt }) => [stream, JSON.stringify(receipt)]);
  const database = openJournal(logsDirectory);
  try {
    insertRetainedReceipts(database, rows);
    database.exec("COMMIT");
  } finally {
    database.close();
  }
}

export function readTelemetryReceipts(logsDirectory) {
  if (!existsSync(join(logsDirectory, "rtk-telemetry.sqlite"))) return [];
  const database = openJournal(logsDirectory, { readOnly: true });
  try {
    return database.prepare("SELECT stream, payload FROM receipts ORDER BY sequence").all();
  } finally {
    database.close();
  }
}

export function telemetryJournalStatus(logsDirectory) {
  const filename = join(logsDirectory, "rtk-telemetry.sqlite");
  const counts = { langfuse: 0, "eight-pillar": 0 };
  let database;
  try {
    const info = lstatSync(filename, { throwIfNoEntry: false });
    if (!info) return { state: "absent", counts, legacySnapshotImported: false };
    if (!info.isFile() || (info.mode & 0o777) !== 0o600) return { state: "unavailable" };
    database = new DatabaseSync(filename, { readOnly: true });
    database.exec("PRAGMA busy_timeout = 500; BEGIN");
    for (const { stream, count } of database.prepare(
      "SELECT stream, COUNT(*) AS count FROM receipts GROUP BY stream",
    ).all()) counts[stream] = count;
    const hasMigrations = database.prepare(
      "SELECT 1 FROM sqlite_schema WHERE type = 'table' AND name = 'migrations'",
    ).get();
    const legacySnapshotImported = Boolean(hasMigrations && database.prepare(
      "SELECT 1 FROM migrations WHERE source = 'legacy-jsonl'",
    ).get());
    return { state: "available", counts, legacySnapshotImported };
  } catch {
    return { state: "unavailable" };
  } finally {
    database?.close();
  }
}

const LEGACY_SOURCES = [
  ["telemetry-spool-archive.jsonl", null],
  ["langfuse-spool.jsonl", "langfuse"],
  ["telemetry-8pillar-spool.jsonl", "eight-pillar"],
];

export function importLegacyTelemetrySnapshot(logsDirectory, snapshotDirectory) {
  const digest = createHash("sha256");
  const rows = [];
  for (const [name, stream] of LEGACY_SOURCES) {
    const path = join(snapshotDirectory, name);
    const info = lstatSync(path, { throwIfNoEntry: false });
    if (!info) continue;
    if (!info.isFile() || (info.mode & 0o077) !== 0 || info.size > 16 * 1024 * 1024) {
      throw new Error(`Invalid legacy telemetry snapshot file: ${name}`);
    }
    const bytes = readFileSync(path);
    digest.update(name + "\0" + bytes.length + "\0").update(bytes);
    for (const [index, line] of bytes.toString("utf8").split(/\r?\n/).entries()) {
      if (!line.trim()) continue;
      try {
        const receipt = JSON.parse(line);
        if (!receipt || typeof receipt !== "object" || Array.isArray(receipt)) throw new TypeError();
        const inferredStream = receipt.pillars || receipt.sink ? "eight-pillar" : "langfuse";
        if (receipt.runId) {
          delete receipt.events;
          delete receipt.failures;
        }
        rows.push({ timestamp: Date.parse(receipt.timestamp) || 0,
                    values: [stream ?? inferredStream, JSON.stringify(receipt)] });
      } catch {
        throw new Error(`Invalid legacy telemetry record: ${name}:${index + 1}`);
      }
    }
  }
  const signature = digest.digest("hex");
  const retained = rows.sort((a, b) => a.timestamp - b.timestamp).slice(-RETAINED_RECEIPTS);
  const database = openJournal(logsDirectory);
  try {
    const previous = database.prepare("SELECT digest FROM migrations WHERE source = ?").get("legacy-jsonl");
    if (previous) {
      if (previous.digest !== signature) throw new Error("Legacy telemetry snapshot differs from the imported snapshot");
      return { imported: 0, alreadyImported: true };
    }
    if (database.prepare("SELECT 1 FROM receipts LIMIT 1").get()) {
      throw new Error("Import legacy telemetry before enabling journal writers");
    }
    insertRetainedReceipts(database, retained.map(({ values }) => values));
    database.prepare("INSERT INTO migrations (source, digest) VALUES (?, ?)").run("legacy-jsonl", signature);
    database.exec("COMMIT");
    return { imported: retained.length, alreadyImported: false };
  } finally {
    database.close();
  }
}
