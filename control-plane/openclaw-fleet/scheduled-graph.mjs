import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { promisify } from "node:util";
import { dispatchGraphTurn } from "./graph-dispatch.mjs";
import { prepareWorkerBundleWorktree } from "../../bin/git-reconciliation.ts";
import {
  claimRepositoryIntegrationWriterLease, createRunState, digest, dispatchReadyTaskInRun,
  registerDurableTask, saveRunState,
} from "../../bin/orchestration-run-state.ts";

const execute = promisify(execFile);

async function run({ plan, checkout, repoId, runId, promptPath, deadlineEpoch }) {
  const model = plan.model === undefined ? "codex" : plan.model;
  if (!["codex", "opencode-deepseek", "claude-deepseek"].includes(model)) throw new Error("Invalid scheduled graph model");
  const timeout = () => Math.floor(deadlineEpoch * 1000 - Date.now());
  if (timeout() < 1000) throw new Error("Scheduled graph deadline expired");
  const project = "fleet_" + runId.replaceAll("-", "");
  const indexed = await execute(plan.graphBinary, ["cli", "--quiet", "--json", "index_repository",
    JSON.stringify({ repo_path: checkout, name: project, mode: "fast" })],
  { cwd: checkout, timeout: timeout(), maxBuffer: 1024 * 1024 });
  if (JSON.parse(indexed.stdout).structuredContent?.status !== "indexed") {
    throw new Error("Graph indexing failed");
  }

  const taskId = "scheduled-graph";
  const now = new Date().toISOString();
  const objective = await readFile(promptPath, "utf8");
  const taskDigest = digest({ objective, ownedPaths: plan.ownedPaths, checks: plan.checks });
  const state = registerDurableTask(createRunState(runId, taskId), {
    taskId, taskDigest, owner: "fleet",
  }, now);
  const dispatch = dispatchReadyTaskInRun(state, {
    taskId, taskDigest, workerId: "fleet", centralOwner: "fleet",
    objective: "Execute the scheduled repository task",
    ownedPaths: plan.ownedPaths, acceptance: plan.checks.map((check) => JSON.stringify(check)), now,
  });
  const lease = claimRepositoryIntegrationWriterLease(dispatch.state, {
    repository: repoId, claimantRunId: runId, now, ttlMs: timeout(),
  });
  const statePath = join(plan.stateRoot, runId + ".json");
  saveRunState(statePath, lease.state);
  const config = JSON.parse(await readFile(new URL("../../config/instruction-targets.json", import.meta.url), "utf8"));
  const final = await dispatchGraphTurn({
    gatewaySdk: plan.gatewaySdk, gatewayUrl: plan.gatewayUrl, admissionRoot: plan.admissionRoot,
    agentId: plan.agentId, promptPath, timeoutSec: Math.floor(timeout() / 1000),
    admission: {
      runId, sessionKey: "agent:" + plan.agentId + ":" + runId, statePath,
      model, checkout, repoId, durableRunId: runId, dispatchId: dispatch.execution.dispatchId,
      attempt: dispatch.execution.attempt, leaseId: lease.lease.leaseId, taskId, expiresAt: lease.lease.expiresAt,
    },
    preparation: { binary: plan.graphBinary, project, paths: plan.paths, context: {
      taskId, policyVersion: config.canonicalPolicy.policyVersion, toolVersions: { cbm: plan.graphVersion },
      evidence: [], decisions: [], failedAttempts: [], uncertainties: [], tests: [],
      nextAction: "Use the guarded graph to inspect the leased checkout",
    } },
  });
  if (final?.runId !== runId || final.status !== "ok") throw new Error("Scheduled graph turn did not complete");
  return final;
}

try {
  const [action, file] = process.argv.slice(2);
  const request = JSON.parse(await readFile(file, "utf8"));
  if (action !== "run" && action !== "reconcile") throw new Error("Unknown graph scheduler operation");
  const result = action === "run" ? await run(request) : prepareWorkerBundleWorktree(request);
  process.stdout.write(JSON.stringify(result) + "\n");
} catch (error) {
  process.stderr.write("Scheduled graph operation failed: " + (error instanceof Error ? error.message : "unknown error") + "\n");
  process.exitCode = 1;
}
