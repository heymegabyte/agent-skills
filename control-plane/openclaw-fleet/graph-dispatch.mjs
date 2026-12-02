import { readFile } from "node:fs/promises";
import { isAbsolute, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { publishGraphAdmission } from "./graph-admission.mjs";

// The coordinator supplies host paths and the already-authorized dispatch
// record. Only the gateway run ID and session key cross the RPC boundary.
export async function dispatchGraphTurn({
  gatewaySdk, gatewayUrl, admissionRoot, admission, promptPath, agentId, timeoutSec,
}) {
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
  const message = await readFile(promptPath, "utf8");
  if (!message.trim() || Buffer.byteLength(message) > 1024 * 1024) {
    throw new Error("Invalid graph dispatch prompt size");
  }
  const { callGatewayFromCli } = await import(pathToFileURL(gatewaySdk).href);
  if (typeof callGatewayFromCli !== "function") throw new Error("Installed OpenClaw gateway SDK is incompatible");
  await publishGraphAdmission(admissionRoot, admission);
  // A transport error leaves the published admission in place for
  // reconciliation. Issuing a new ID here could launch the task twice.
  return callGatewayFromCli("agent", {
    expectUrl: target.origin, json: true, expectFinal: true, timeout: String((timeoutSec + 15) * 1000),
  }, {
    idempotencyKey: admission.runId, sessionKey: admission.sessionKey,
    message, agentId, timeout: timeoutSec,
  });
}


if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  try {
    if (process.argv.length !== 3 || !isAbsolute(process.argv[2])) {
      throw new Error("Expected one absolute coordinator request path");
    }
    const raw = await readFile(process.argv[2], "utf8");
    if (Buffer.byteLength(raw) > 32768) throw new Error("Coordinator request exceeds the byte limit");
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
