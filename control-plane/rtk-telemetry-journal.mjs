import { isUtf8 } from "node:buffer";
import { createHash } from "node:crypto";
import { constants, fchmodSync, fstatSync, fsyncSync, writeFileSync, closeSync, existsSync, lstatSync, openSync, readSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";

const RETAINED_RECEIPTS = 500;
const MAX_LEGACY_BYTES = 16 * 1024 * 1024;

function privateFile(filename, readOnly = false) {
  if (!readOnly) {
    try {
      closeSync(openSync(filename, "wx", 0o600));
    } catch (error) {
      if (error.code !== "EEXIST") throw error;
    }
  }
  const info = lstatSync(filename);
  if (!info.isFile() || info.nlink !== 1 || (info.mode & 0o777) !== 0o600) {
    throw new Error("Expected a private telemetry file");
  }
}

// Only synchronous file operations belong inside this reservation. Never
// unlink its inode on release. Another process may already be waiting on it.
export function withTelemetryLock(logsDirectory, operation) {
  const filename = join(logsDirectory, ".telemetry-maintenance.sqlite");
  privateFile(filename);
  const lock = new DatabaseSync(filename, { timeout: 2000 });
  try {
    lock.exec("BEGIN IMMEDIATE");
    return operation();
  } finally {
    lock.close();
  }
}

export function appendLegacyTelemetry(logsDirectory, entries) {
  return withTelemetryLock(logsDirectory, () => {
    for (const { stream, receipt } of entries) {
      const name = stream === "langfuse" ? "langfuse-spool.jsonl"
        : stream === "eight-pillar" ? "telemetry-8pillar-spool.jsonl"
        : stream === "score" ? "langfuse-scores.jsonl" : null;
      if (!name) throw new TypeError("Unknown telemetry stream");
      const { O_WRONLY, O_APPEND, O_CREAT, O_NOFOLLOW, O_NONBLOCK } = constants;
      const fd = openSync(join(logsDirectory, name), O_WRONLY | O_APPEND | O_CREAT | O_NOFOLLOW | O_NONBLOCK, 0o600);
      try {
        const info = fstatSync(fd);
        if (!info.isFile() || info.nlink !== 1) throw new Error("Invalid receipt destination");
        fchmodSync(fd, 0o600);
        writeFileSync(fd, JSON.stringify(receipt) + "\n");
        fsyncSync(fd);
      } finally {
        closeSync(fd);
      }
    }
  });
}

function openJournal(logsDirectory, { readOnly = false } = {}) {
  const filename = join(logsDirectory, "rtk-telemetry.sqlite");
  // Only initial publication can race legacy maintenance. Later journal
  // transactions use their own SQLite writer lock.
  if (!readOnly && !existsSync(filename)) {
    withTelemetryLock(logsDirectory, () => privateFile(filename));
  } else {
    privateFile(filename, true);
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
    if (lstatSync(logsDirectory, { throwIfNoEntry: false })?.isSymbolicLink()) return { state: "unavailable" };
    const info = lstatSync(filename, { throwIfNoEntry: false });
    if (!info) return { state: "absent", counts, legacySnapshotImported: false };
    database = openJournal(logsDirectory, { readOnly: true });
    database.exec("PRAGMA busy_timeout = 500; BEGIN");
    for (const { stream, count } of database.prepare(
      "SELECT stream, COUNT(*) AS count FROM receipts GROUP BY stream",
    ).all()) {
      if (typeof stream !== "string" || !Object.hasOwn(counts, stream) || !Number.isSafeInteger(count) || count < 1) {
        return { state: "unavailable" };
      }
      counts[stream] = count;
    }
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

function unchanged(first, last) {
  return first.dev === last.dev && first.ino === last.ino &&
    first.size === last.size && first.ctimeMs === last.ctimeMs && first.nlink === last.nlink;
}

function readLegacyFile(file, requirePrivate) {
  const info = lstatSync(file, { throwIfNoEntry: false });
  if (!info) return null;
  if (!info.isFile() || info.nlink !== 1 || info.size > MAX_LEGACY_BYTES ||
      (requirePrivate && (info.mode & 0o077) !== 0)) throw new Error("Invalid legacy telemetry file");
  const fd = openSync(file, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const before = fstatSync(fd);
    if (!before.isFile() || !unchanged(info, before)) throw new Error("Legacy telemetry file changed");
    const bytes = Buffer.alloc(before.size);
    for (let offset = 0; offset < bytes.length;) {
      const read = readSync(fd, bytes, offset, bytes.length - offset, null);
      if (!read) throw new Error("Incomplete legacy telemetry file");
      offset += read;
    }
    if (!unchanged(before, fstatSync(fd)) || !unchanged(before, lstatSync(file))) {
      throw new Error("Legacy telemetry file changed");
    }
    if (!isUtf8(bytes)) throw new Error("Invalid legacy telemetry encoding");
    return bytes;
  } finally {
    closeSync(fd);
  }
}

// Diagnostics only. Never return receipt contents or treat a failed read as an empty spool.
export function legacyTelemetryCount(directory, stream) {
  const source = LEGACY_SOURCES.find(([, kind]) => kind !== null && kind === stream);
  if (!source) throw new TypeError("Unknown telemetry stream");
  try {
    if (lstatSync(directory, { throwIfNoEntry: false })?.isSymbolicLink()) return null;
    const bytes = readLegacyFile(join(directory, source[0]), false);
    if (!bytes) return 0;
    let count = 0;
    for (let start = 0; start < bytes.length;) {
      const end = bytes.indexOf(10, start);
      const line = bytes.toString("utf8", start, end < 0 ? bytes.length : end).trim();
      start = end < 0 ? bytes.length : end + 1;
      if (!line) continue;
      const row = JSON.parse(line);
      if (!row || typeof row !== "object" || Array.isArray(row)) return null;
      count++;
    }
    return count;
  } catch {
    return null;
  }
}

function readLegacySnapshot(directory) {
  const root = lstatSync(directory);
  if (!root.isDirectory()) throw new Error("Invalid legacy telemetry snapshot directory");
  const digest = createHash("sha256");
  const files = new Map();
  for (const [name] of LEGACY_SOURCES) {
    const bytes = readLegacyFile(join(directory, name), true);
    if (!bytes) continue;
    digest.update(name + "\0" + bytes.length + "\0").update(bytes);
    files.set(name, bytes);
  }
  if (!unchanged(root, lstatSync(directory))) throw new Error("Legacy telemetry snapshot directory changed");
  return { signature: digest.digest("hex"), files };
}

function parseLegacyRows(files) {
  const rows = [];
  for (const [name, stream] of LEGACY_SOURCES) {
    const bytes = files.get(name);
    if (!bytes) continue;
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
  // Keep one extra row so the journal can detect a pair crossing the cutoff.
  return rows.sort((a, b) => a.timestamp - b.timestamp)
    .slice(-(RETAINED_RECEIPTS + 1)).map(({ values }) => values);
}

function insertImportedReceipts(database, rows) {
  const { previous } = database.prepare("SELECT COALESCE(MAX(sequence), 0) AS previous FROM receipts").get();
  insertRetainedReceipts(database, rows);
  return database.prepare("SELECT COUNT(*) AS count FROM receipts WHERE sequence > ?").get(previous).count;
}

export function importLegacyTelemetrySnapshot(logsDirectory, snapshotDirectory) {
  const { signature, files } = readLegacySnapshot(snapshotDirectory);
  const retained = parseLegacyRows(files);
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
    const imported = insertImportedReceipts(database, retained);
    database.prepare("INSERT INTO migrations (source, digest) VALUES (?, ?)").run("legacy-jsonl", signature);
    database.exec("COMMIT");
    return { imported, alreadyImported: false };
  } finally {
    database.close();
  }
}


// Use an immutable final snapshot after all legacy writers have stopped.
export function importLegacyTelemetryTail(logsDirectory, baselineDirectory, finalDirectory) {
  const baseline = readLegacySnapshot(baselineDirectory);
  const final = readLegacySnapshot(finalDirectory);
  const additions = new Map();
  for (const [name, stream] of LEGACY_SOURCES) {
    const original = baseline.files.get(name);
    const current = final.files.get(name);
    if (original && (!current || !current.subarray(0, original.length).equals(original))) {
      throw new Error(`Legacy telemetry baseline changed: ${name}`);
    }
    if (!stream) {
      if (Boolean(original) !== Boolean(current) || original?.length !== current?.length) {
        throw new Error("Legacy telemetry archive changed after import");
      }
      continue;
    }
    const tail = current?.subarray(original?.length ?? 0);
    if (tail?.length) {
      if ((original?.length && original.at(-1) !== 10) || tail.at(-1) !== 10) {
        throw new Error(`Legacy telemetry tail ends at an incomplete line: ${name}`);
      }
      additions.set(name, tail);
    }
  }
  const rows = parseLegacyRows(additions);
  const database = openJournal(logsDirectory);
  try {
    const migration = database.prepare("SELECT digest FROM migrations WHERE source = ?");
    if (migration.get("legacy-jsonl")?.digest !== baseline.signature) {
      throw new Error("Legacy telemetry baseline does not match the imported snapshot");
    }
    const previous = migration.get("legacy-jsonl-tail");
    if (previous) {
      if (previous.digest !== final.signature) throw new Error("Legacy telemetry tail was already finalized");
      return { imported: 0, alreadyImported: true };
    }
    const imported = insertImportedReceipts(database, rows);
    database.prepare("INSERT INTO migrations (source, digest) VALUES (?, ?)").run("legacy-jsonl-tail", final.signature);
    database.exec("COMMIT");
    return { imported, alreadyImported: false };
  } finally {
    database.close();
  }
}
