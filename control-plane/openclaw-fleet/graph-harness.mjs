import { join } from "node:path";
import { withGraphAdmission } from "./graph-admission.mjs";

// The runtime owner supplies a host-enforced worker launcher. It receives
// scope and a deadline, and returns the fleet CLI's parsed output and exit.
export function createGraphHarness({ admission, logRoot, launch, model = "codex" }) {
  const id = "fleet-graph";
  return {
    id,
    label: "Fleet checkpoint graph",
    autoSelection: { providerIds: [] },
    executionEnvironment: "host-only",
    supports: ({ provider, modelId }) => ({
      supported: provider === id && modelId === model,
    }),
    async runAttempt(params) {
      const { runId, sessionKey, abortSignal, hostCapabilities, timeoutMs } = params;
      if (typeof hostCapabilities?.assertActive !== "function"
        || params.provider !== id || params.modelId !== model
        || params.pluginHarnessToolPolicyRestricted || params.sandbox
        || !Number.isFinite(timeoutMs) || timeoutMs <= 0) {
        throw new Error("Graph harness requires an active unrestricted host attempt");
      }
      const signals = [abortSignal, hostCapabilities.signal].filter(Boolean);
      const signal = signals.length ? AbortSignal.any(signals) : undefined;
      const assertCurrent = () => hostCapabilities.assertActive();
      const deadlineEpoch = Date.now() / 1000 + timeoutMs / 1000;
      const outcome = await withGraphAdmission({
        ...admission, runId, sessionKey, signal, assertCurrent, model,
      }, ({ checkout, endpoint, expiresAt }) => launch({
        checkout, endpoint, prompt: params.prompt, runId,
        logDir: join(logRoot, runId), deadlineEpoch: Math.min(deadlineEpoch, Date.parse(expiresAt) / 1000),
        signal, assertCurrent,
      })).catch((error) => {
        signal?.throwIfAborted();
        const reason = error?.code === "ENOENT" ? "missing admission or endpoint"
          : error?.code === "EEXIST" ? "admission already consumed" : "admission or launch failed";
        throw new Error(`Isolated graph attempt rejected: ${reason}`);
      });
      signal?.throwIfAborted();
      assertCurrent();
      if (outcome.exitCode !== 0 || typeof outcome.result !== "string" || !outcome.result.trim()) {
        const exit = Number.isInteger(outcome.exitCode) ? ` (exit ${outcome.exitCode})` : "";
        throw new Error(`Isolated fleet launcher failed${exit}`);
      }
      return {
        terminal: { kind: "ok" },
        sessionIdUsed: params.sessionId,
        sessionFileUsed: params.sessionFile,
        agentHarnessId: id,
        messagesSnapshot: [],
        assistantTexts: [outcome.result],
        toolMetas: [],
        lastAssistant: undefined,
        didSendViaMessagingTool: false,
        messagingToolSentTexts: [],
        messagingToolSentMediaUrls: [],
        messagingToolSentTargets: [],
        cloudCodeAssistFormatError: false,
      };
    },
  };
}
