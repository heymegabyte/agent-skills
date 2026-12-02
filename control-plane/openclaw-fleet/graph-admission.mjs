import { execFile, spawn } from "node:child_process";
import { closeSync, openSync } from "node:fs";
import { link, mkdtemp, readFile, realpath, rm, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { promisify } from "node:util";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const execute = promisify(execFile);

function verifyRecord(record, runId, sessionKey) {
  const fields = ["statePath", "taskId", "repoId", "checkout", "durableRunId", "dispatchId", "leaseId", "checkpointId"];
  if (!record || typeof runId !== "string" || !uuid.test(runId) || record.runId !== runId || record.sessionKey !== sessionKey
    || typeof sessionKey !== "string" || !sessionKey
    || !fields.every((key) => typeof record[key] === "string" && record[key] && !record[key].includes("\0"))
    || (record.model !== undefined && !["codex", "opencode-deepseek", "claude-deepseek"].includes(record.model))
    || !Number.isSafeInteger(record.attempt) || record.attempt < 1
    || !isAbsolute(record.statePath) || !isAbsolute(record.checkout)
    || !(Date.parse(record.expiresAt) > Date.now())) {
    throw new Error("Gateway admission identity or expiry mismatch");
  }
}

// Publish a complete record without replacing an existing request or
// reopening a consumed one. The coordinator submits the RPC after this returns.
export async function publishGraphAdmission(admissionRoot, record) {
  verifyRecord(record, record?.runId, record?.sessionKey);
  await publishPrivateRecord(admissionRoot, record.runId + ".json", record);
}

async function publishPrivateRecord(admissionRoot, filename, record) {
  const raw = JSON.stringify(record);
  if (Buffer.byteLength(raw) > 16384) throw new Error("Gateway admission exceeds the byte limit");
  const staging = await mkdtemp(join(admissionRoot, ".pending-"));
  try {
    const source = join(staging, "record.json");
    await writeFile(source, raw, { mode: 0o600, flag: "wx" });
    await link(source, join(admissionRoot, filename));
  } finally {
    await rm(staging, { recursive: true, force: true });
  }
}

// The coordinator owns this directory outside all worker checkouts. Request
// metadata selects a record, while the record supplies the authorization.
export async function consumeGraphAdmission({
  runId, sessionKey, admissionRoot, stateRoot, graphBinary, validator, signal, assertCurrent, model = "codex",
}) {
  if (typeof runId !== "string" || !uuid.test(runId) || typeof sessionKey !== "string") {
    throw new Error("Invalid gateway dispatch identity");
  }
  const file = join(admissionRoot, runId);
  const raw = await readFile(file + ".json", "utf8");
  if (Buffer.byteLength(raw) > 16384) throw new Error("Gateway admission exceeds the byte limit");
  const record = JSON.parse(raw);
  verifyRecord(record, runId, sessionKey);
  if ((record.model ?? "codex") !== model) throw new Error("Gateway admission model mismatch");
  const state = await realpath(record.statePath);
  const pathFromStateRoot = relative(await realpath(stateRoot), state);
  if (!pathFromStateRoot || pathFromStateRoot === ".." || pathFromStateRoot.startsWith(".." + sep)
    || isAbsolute(pathFromStateRoot)) {
    throw new Error("Gateway admission state is outside the configured root");
  }
  signal?.throwIfAborted();
  assertCurrent?.();
  const { stdout } = await execute(process.execPath, [
    "--experimental-strip-types", validator, "--dispatch-binding", graphBinary,
    state, record.taskId, record.repoId, record.checkout, record.durableRunId,
    record.dispatchId, String(record.attempt), record.leaseId, record.checkpointId,
  ], { signal, timeout: 30000, maxBuffer: 32768 });
  if (!(Date.parse(record.expiresAt) > Date.now())) throw new Error("Gateway admission expired during verification");
  signal?.throwIfAborted();
  assertCurrent?.();
  // Keep the marker even if launch fails or its outcome is indeterminate.
  // The coordinator must reconcile that attempt before authorizing a new ID.
  closeSync(openSync(file + ".consumed", "wx", 0o600));
  return { checkout: record.checkout, binding: stdout.trim(), expiresAt: record.expiresAt };
}


// launch receives only the mount source and checkout. The worker never needs
// the host binding, durable state path, index home or admission directory.
export async function withGraphAdmission(options, launch) {
  const { checkout, binding, expiresAt } = await consumeGraphAdmission(options);
  const { binary, statePath, taskId, checkpointId, repoId } = JSON.parse(binding);
  const endpoint = await mkdtemp(join(options.socketRoot, "g-"));
  let launched = false;
  let outcome;
  try {
    const broker = spawn(process.execPath, [
      "--experimental-strip-types", join(dirname(resolve(options.validator)), "context-graph-mcp.ts"),
      "--socket", join(endpoint, "graph.sock"),
      "--receipt", join(options.admissionRoot, options.runId + ".graph-receipt.json"), binary, statePath, taskId, checkpointId, repoId, checkout,
    ], { cwd: checkout, stdio: ["ignore", "ignore", "ignore", "ipc"], detached: true });
    const closed = new Promise((resolve) => broker.once("close", resolve));
    try {
      let abort;
      let timer;
      await new Promise((resolve, reject) => {
        abort = () => reject(options.signal.reason);
        timer = setTimeout(() => reject(new Error("Graph endpoint startup timed out")), 5000);
        broker.once("message", (message) => {
          if (message === "graph-ready") resolve();
          else reject(new Error("Invalid graph endpoint readiness response"));
        });
        broker.once("error", reject);
        broker.once("exit", () => reject(new Error("Graph endpoint stopped before launch")));
        options.signal?.addEventListener("abort", abort, { once: true });
        if (options.signal?.aborted) abort();
      }).finally(() => {
        clearTimeout(timer);
        options.signal?.removeEventListener("abort", abort);
      });
      options.signal?.throwIfAborted();
      options.assertCurrent?.();
      if (!(Date.parse(expiresAt) > Date.now())) throw new Error("Graph admission expired before worker launch");
      launched = true;
      outcome = await launch({ checkout, endpoint, expiresAt });
      return outcome;
    } finally {
      if (broker.pid && broker.exitCode === null && broker.signalCode === null) {
        try {
          process.kill(-broker.pid, "SIGKILL");
        } catch (error) {
          if (error.code !== "ESRCH") throw error;
        }
      }
      await closed;
    }
  } finally {
    await rm(endpoint, { recursive: true, force: true });
    if (launched) {
      try {
        await publishPrivateRecord(options.admissionRoot, options.runId + ".terminal.json", {
          runId: options.runId, taskId, repoId, checkout, checkpointId,
          exitCode: Number.isInteger(outcome?.exitCode) ? outcome.exitCode : null,
        });
      } catch {
        // Evidence publication does not change the worker's actual outcome.
        process.stderr.write("Graph terminal receipt could not be published\n");
      }
    }
  }
}
