import assert from "node:assert/strict";
import fs from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { flushAndArchiveTelemetrySpools } from "../bin/lib/sovereign-8-pillar-agent-telemetry.ts";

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
