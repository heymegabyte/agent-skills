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
        || !Number.isFinite(timeoutMs) || timeoutMs < 1 || timeoutMs > 2_147_483_647) {
        throw new Error("Graph harness requires an active unrestricted host attempt");
      }
      const clock = new AbortController();
      const signal = AbortSignal.any([abortSignal, hostCapabilities.signal, clock.signal].filter(Boolean));
      const expire = () => clock.abort(new DOMException("Graph attempt timed out", "TimeoutError"));
      let deadline = Date.now() + Math.floor(timeoutMs);
      let timer = setTimeout(expire, Math.floor(timeoutMs));
      const assertCurrent = () => {
        if (Date.now() >= deadline) expire();
        signal.throwIfAborted();
        hostCapabilities.assertActive();
      };

      let launching = false;
      let outcome;
      try {
        assertCurrent();
        outcome = await withGraphAdmission({
          ...admission, runId, sessionKey, signal, assertCurrent, model,
        }, async ({ checkout, endpoint, expiresAt }) => {
          launching = true;
          const expiry = Date.parse(expiresAt);
          if (expiry < deadline) {
            deadline = expiry;
            clearTimeout(timer);
            timer = setTimeout(expire, Math.max(1, deadline - Date.now()));
          }
          assertCurrent();
          const reply = await launch({
            checkout, endpoint, prompt: params.prompt, runId,
            logDir: join(logRoot, runId), deadlineEpoch: deadline / 1000,
            signal, assertCurrent,
          });
          // Admission records the callback's exit code before returning to the host.
          assertCurrent();
          if (!Number.isInteger(reply?.exitCode)
            || (reply.exitCode === 0 && (typeof reply.result !== "string" || !reply.result.trim()))) {
            throw new Error("Invalid worker result");
          }
          return reply;
        });
        assertCurrent();
      } catch (error) {
        signal.throwIfAborted();
        if (launching) throw new Error("Isolated fleet launcher failed");
        const reason = error?.code === "ENOENT" ? "missing admission or endpoint"
          : error?.code === "EEXIST" ? "admission already consumed" : "admission or launch failed";
        throw new Error(`Isolated graph attempt rejected: ${reason}`);
      } finally {
        clearTimeout(timer);
      }
      if (outcome.exitCode !== 0) throw new Error(`Isolated fleet launcher failed (exit ${outcome.exitCode})`);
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
