import { constants, open, unlink } from "node:fs/promises";
import { isAbsolute, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { publishGraphAdmission } from "./graph-admission.mjs";

// Limit the actual read even when the file grows after its initial stat.
export async function readGraphFile(path, limit) {
  const file = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const info = await file.stat();
    if (!info.isFile() || info.size > limit) throw new Error("Expected regular graph file within byte limit");
    const bytes = Buffer.alloc(limit + 1);
    let size = 0;
    while (size <= limit) {
      const { bytesRead } = await file.read(bytes, size, bytes.length - size, null);
      if (!bytesRead) return bytes.subarray(0, size);
      size += bytesRead;
    }
    throw new Error("Graph file exceeds byte limit");
  } finally {
    await file.close();
  }
}

export async function readGraphPrompt(path) {
  const message = new TextDecoder("utf-8", { fatal: true }).decode(await readGraphFile(path, 1024 * 1024));
  if (!message.trim()) throw new Error("Invalid graph dispatch prompt size");
  return message;
}

function remainingSeconds(timeoutSec, expiresAt) {
  const remaining = Math.floor((Date.parse(expiresAt) - Date.now()) / 1000);
  if (!(remaining >= 1)) throw new Error("Graph dispatch lease expired");
  return Math.min(timeoutSec, remaining);
}

// The coordinator supplies host paths and the already-authorized dispatch
// record. Only the gateway run ID and session key cross the RPC boundary.
export async function dispatchGraphTurn({
  gatewaySdk, gatewayUrl, admissionRoot, admission, promptPath, agentId, timeoutSec, preparation,
}, graphEnv = process.env, promptSnapshot) {
  if (![gatewaySdk, admissionRoot, promptPath].every((path) => typeof path === "string" && isAbsolute(path))
    || typeof agentId !== "string" || !/^[a-z0-9][a-z0-9_-]*$/.test(agentId)
    || typeof admission?.sessionKey !== "string" || !admission.sessionKey.startsWith("agent:" + agentId + ":") || !Number.isSafeInteger(timeoutSec)
    || timeoutSec < 1 || timeoutSec > 3600) {
    throw new Error("Invalid host graph dispatch configuration");
  }
  const target = new URL(gatewayUrl);
  if (target.protocol !== "ws:" || !["127.0.0.1", "[::1]"].includes(target.hostname)
    || !target.port || target.username || target.password || target.pathname !== "/"
    || target.search || target.hash) {
    throw new Error("Graph dispatch requires the configured loopback gateway");
  }
  const message = promptSnapshot ?? await readGraphPrompt(promptPath);
  if (!message.trim() || Buffer.byteLength(message) > 1024 * 1024) {
    throw new Error("Invalid graph dispatch prompt size");
  }
  const { callGatewayFromCli } = await import(pathToFileURL(gatewaySdk).href);
  if (typeof callGatewayFromCli !== "function") throw new Error("Installed OpenClaw gateway SDK is incompatible");
  let expiresAt = admission.expiresAt;
  remainingSeconds(timeoutSec, expiresAt);
  if (preparation === undefined) {
    await publishGraphAdmission(admissionRoot, admission);
  } else {
    if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(admission.runId)
      || admission.checkpointId !== undefined || !isAbsolute(admission.statePath) || !isAbsolute(admission.checkout)
      || !isAbsolute(preparation.binary) || preparation.context?.taskId !== admission.taskId) {
      throw new Error("Invalid graph checkpoint preparation");
    }
    const pending = join(admissionRoot, admission.runId + ".preparing");
    const reservation = await open(pending, "wx", 0o600);
    try {
      try {
        await readGraphFile(join(admissionRoot, admission.runId + ".json"), 16384);
        throw Object.assign(new Error("Graph admission already published"), { code: "EEXIST" });
      } catch (error) {
        if (error.code !== "ENOENT") throw error;
      }
      const { prepareGraphCheckpoint } = await import("../../bin/context-graph-checkpoint.ts");
      const { bindCodebaseMemoryCli } = await import("../../bin/context-graph.ts");
      const checkpoint = await prepareGraphCheckpoint({
        ...admission, repoId: admission.repoId, project: preparation.project, paths: preparation.paths,
        call: bindCodebaseMemoryCli(preparation.binary, admission.checkout, graphEnv),
        previousGeneration: preparation.previousGeneration,
        context: { ...preparation.context, expiresAt: admission.expiresAt },
      });
      expiresAt = checkpoint.expiresAt;
      remainingSeconds(timeoutSec, expiresAt);
      await publishGraphAdmission(admissionRoot, { ...admission, ...checkpoint });
    } finally {
      await reservation.close();
      await unlink(pending);
    }
  }
  // A transport error leaves the published admission in place for
  // reconciliation. Issuing a new ID here could launch the task twice.
  const budget = remainingSeconds(timeoutSec, expiresAt);
  return callGatewayFromCli("agent", {
    expectUrl: target.origin, json: true, expectFinal: true, timeout: String((budget + 15) * 1000),
  }, {
    idempotencyKey: admission.runId, sessionKey: admission.sessionKey,
    message, agentId, timeout: budget,
  });
}


if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  try {
    if (process.argv.length !== 3 || !isAbsolute(process.argv[2])) {
      throw new Error("Expected one absolute coordinator request path");
    }
    const raw = new TextDecoder("utf-8", { fatal: true }).decode(await readGraphFile(process.argv[2], 32768));
    const options = JSON.parse(raw);
    const result = await dispatchGraphTurn(options);
    if (result?.runId !== options.admission.runId) throw new Error("Gateway result run identity mismatch");
    process.stdout.write(JSON.stringify(result) + "\n");
    if (result.status !== "ok") process.exitCode = 1;
  } catch (error) {
    const code = typeof error?.code === "string" && /^[A-Z0-9_]+$/.test(error.code) ? ` (${error.code})` : "";
    process.stderr.write(`Graph dispatch failed${code}. Reconcile the admission before retrying.\n`);
    process.exitCode = 1;
  }
}
