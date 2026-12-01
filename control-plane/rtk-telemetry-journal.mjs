import { closeSync, existsSync, lstatSync, openSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";

const RETAINED_RECEIPTS = 500;

function openJournal(logsDirectory) {
  const filename = join(logsDirectory, "rtk-telemetry.sqlite");
  try {
    closeSync(openSync(filename, "wx", 0o600));
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
  }
  const info = lstatSync(filename);
  if (!info.isFile() || (info.mode & 0o777) !== 0o600) {
    throw new Error("RTK telemetry journal is not a private file");
  }
  const database = new DatabaseSync(filename);
  try {
    database.exec(`
      PRAGMA busy_timeout = 500;
      CREATE TABLE IF NOT EXISTS receipts (
        sequence INTEGER PRIMARY KEY,
        stream TEXT NOT NULL CHECK (stream IN ('langfuse', 'eight-pillar')),
        payload TEXT NOT NULL
      );
    `);
    return database;
  } catch (error) {
    database.close();
    throw error;
  }
}

export function appendTelemetryReceipt(logsDirectory, stream, receipt) {
  appendTelemetryReceipts(logsDirectory, [{ stream, receipt }]);
}

export function appendTelemetryReceipts(logsDirectory, receipts) {
  const rows = receipts.map(({ stream, receipt }) => [stream, JSON.stringify(receipt)]);
  const database = openJournal(logsDirectory);
  try {
    database.exec("BEGIN IMMEDIATE");
    const insert = database.prepare("INSERT INTO receipts (stream, payload) VALUES (?, ?)");
    for (const row of rows) insert.run(...row);
    database.prepare(
      "DELETE FROM receipts WHERE sequence <= (SELECT MAX(sequence) FROM receipts) - ?",
    ).run(RETAINED_RECEIPTS);
    database.exec("COMMIT");
  } finally {
    database.close();
  }
}

export function readTelemetryReceipts(logsDirectory) {
  if (!existsSync(join(logsDirectory, "rtk-telemetry.sqlite"))) return [];
  const database = openJournal(logsDirectory);
  try {
    return database.prepare("SELECT stream, payload FROM receipts ORDER BY sequence").all();
  } finally {
    database.close();
  }
}
