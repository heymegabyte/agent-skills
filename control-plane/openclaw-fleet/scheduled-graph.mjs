import { createHash } from "node:crypto";
import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { assertContextWorktree, captureContextWorktree } from "../../bin/context-worktree.ts";
import { promisify } from "node:util";
import { dispatchGraphTurn, readGraphFile, readGraphPrompt } from "./graph-dispatch.mjs";
import { prepareWorkerBundleWorktree } from "../../bin/git-reconciliation.ts";
import {
  claimRepositoryIntegrationWriterLease, createRunState, digest, dispatchReadyTaskInRun,
  loadRunState, recordContextCheckpointAtPath, registerDurableTask, saveRunState,
} from "../../bin/orchestration-run-state.ts";

const execute = promisify(execFile);

async function run({ plan, checkout, repoId, runId, promptPath, deadlineEpoch }) {
  const model = plan.model === undefined ? "codex" : plan.model;
  if (!["codex", "opencode-deepseek", "claude-deepseek"].includes(model)) throw new Error("Invalid scheduled graph model");
  if (typeof runId !== "string" || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(runId)) {
    throw new Error("Invalid scheduled graph run identity");
  }
  const timeout = () => {
    const remaining = Math.floor(deadlineEpoch * 1000 - Date.now());
    if (!Number.isFinite(deadlineEpoch) || remaining < 1000 || remaining > 3600000) {
      throw new Error("Scheduled graph deadline expired or invalid");
    }
    return remaining;
  };
  timeout();
  const objective = await readGraphPrompt(promptPath);
  const project = "fleet_" + runId.replaceAll("-", "");
  const indexed = await execute(plan.graphBinary, ["cli", "--quiet", "--json", "index_repository",
    JSON.stringify({ repo_path: checkout, name: project, mode: "fast" })],
  { cwd: checkout, timeout: timeout(), maxBuffer: 1024 * 1024 });
  const reply = JSON.parse(indexed.stdout);
  if ((reply?.isError !== undefined && reply.isError !== false) || reply?.structuredContent?.status !== "indexed") {
    throw new Error("Graph indexing failed");
  }

  const taskId = "scheduled-graph";
  const now = new Date().toISOString();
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
  }, process.env, objective);
  if (final?.runId !== runId || final.status !== "ok") throw new Error("Scheduled graph turn did not complete");
  return final;
}

async function completionEvidence(path) {
  const bytes = await readGraphFile(path, 200000);
  try {
    const content = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    if (JSON.parse(content)?.completionState === "in_progress") return bytes;
  } catch {
    // Parser diagnostics can contain private report text.
  }
  throw new Error("Retained completion evidence is invalid");
}

async function retain({ statePath, checkout, repoId, runId, checkpointId, evidencePath, bundlePresent, coordinatorInterrupted }) {
  const state = loadRunState(statePath);
  const latest = state.checkpoints.at(-1);
  const source = latest?.context;
  const worktree = captureContextWorktree(repoId, checkout);
  if (state.runId !== runId || latest?.checkpointId !== checkpointId || !source?.graph || source.taskId !== "scheduled-graph"
    || source.worktree.repoId !== repoId || source.worktree.worktreeRoot !== worktree.worktreeRoot) {
    throw new Error("Retained report does not match the admitted context checkpoint");
  }

  const evidence = await completionEvidence(evidencePath);
  const recordedAt = new Date();
  // A new observation can be retained after the dispatch lease expires.
  // This checkpoint records evidence and confers no new dispatch or publication authority.
  const updated = recordContextCheckpointAtPath(statePath, {
    expectedStateDigest: state.stateDigest,
    recordedAt: recordedAt.toISOString(),
    context: {
      worktree, taskId: source.taskId, policyVersion: source.policyVersion, toolVersions: source.toolVersions,
      evidence: [{ reference: "artifact:fleet-completion.json",
        sha256: createHash("sha256").update(evidence).digest("hex"), complete: true }],
      decisions: [], failedAttempts: ["The scheduler retained an incomplete completion report"],
      uncertainties: [
        ...(bundlePresent ? ["A worker bundle awaits reconciliation"] : []),
        ...(coordinatorInterrupted ? ["The coordinator did not receive a complete result"] : []),
      ],
      tests: [], nextAction: "Validate the retained checkout and reconcile incomplete work before dispatch",
      expiresAt: new Date(recordedAt.getTime() + 86400000).toISOString(),
    },
  });
  return { checkpointId: updated.checkpoints.at(-1).checkpointId, stateDigest: updated.stateDigest };
}

async function verifyRetained({ statePath, stateDigest, checkout, repoId, checkpointId, evidencePath }) {
  const state = loadRunState(statePath);
  if (state.stateDigest !== stateDigest) throw new Error("Retained completion state digest mismatch");
  const latest = state.checkpoints.at(-1);
  const context = latest?.context;
  const evidence = context?.evidence.find((entry) => entry.reference === "artifact:fleet-completion.json");
  if (latest?.checkpointId !== checkpointId || context?.taskId !== "scheduled-graph" || context.graph
    || !evidence?.complete || context.evidence.length !== 1 || !(Date.parse(context.expiresAt) > Date.now())) {
    throw new Error("Retained completion checkpoint is missing or expired");
  }
  const config = JSON.parse(await readFile(new URL("../../config/instruction-targets.json", import.meta.url), "utf8"));
  if (context.policyVersion !== config.canonicalPolicy.policyVersion) {
    throw new Error("Retained completion checkpoint policy changed");
  }
  assertContextWorktree(context.worktree, captureContextWorktree(repoId, checkout));
  const bytes = await completionEvidence(evidencePath);
  if (createHash("sha256").update(bytes).digest("hex") !== evidence.sha256) {
    throw new Error("Retained completion evidence digest mismatch");
  }
  if (loadRunState(statePath).stateDigest !== stateDigest || !(Date.parse(context.expiresAt) > Date.now())) {
    throw new Error("Retained completion checkpoint changed or expired during verification");
  }
  return { checkpointId, evidenceSha256: evidence.sha256 };
}

try {
  const [action, file] = process.argv.slice(2);
  const raw = await readGraphFile(file, 1024 * 1024);
  const request = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(raw));
  if (!["run", "reconcile", "retain", "verify-retained"].includes(action)) throw new Error("Unknown graph scheduler operation");
  const result = action === "run" ? await run(request)
    : action === "retain" ? await retain(request)
      : action === "verify-retained" ? await verifyRetained(request) : prepareWorkerBundleWorktree(request);
  process.stdout.write(JSON.stringify(result) + "\n");
} catch (error) {
  const reason = error instanceof SyntaxError ? "Invalid JSON"
    : error instanceof Error ? error.message : "unknown error";
  process.stderr.write("Scheduled graph operation failed: " + reason + "\n");
  process.exitCode = 1;
}
