#!/usr/bin/env -S node --experimental-strip-types
/**
 * Native TypeScript OpenClaw Fleet CLI Backend (`control-plane/openclaw-fleet/cli.ts`)
 *
 * Replaces legacy `cli.py` with zero-overhead Node 24 TypeScript execution and implements:
 *   1. Unified 4-Harness routing via Claw Router (`cr`) across `claude-1`, `claude-2`, `claude-3`,
 *      `codex`, `gemini`, and `opencode` (plus `deepseek-v4-pro`, `deepseek-flash`, `hybrid-coder`, `ollama`).
 *   2. Per-account 429 / quota-exhaustion circuit breaker (`~/.claw-router/circuit-breaker.json`).
 *   3. Fast local stdio MCP config injection (`--mcp-config ~/.openclaw/fleet-mcp-config.json`).
 *   4. Cross-harness workspace handoff packet (`~/.openclaw/state/handoffs/<workspace-hash>.json`).
 *   5. Dynamic effort, turn-budget, and timeout escalation (`effort-escalator.ts`).
 *   6. Bounded 2500ms fail-open Langfuse telemetry + local JSONL spool (`~/.agentskills/logs/langfuse-spool.jsonl`).
 */

import { execFileSync, spawn, spawnSync } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import {
  accessSync,
  constants,
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  realpathSync,
  readFileSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { homedir } from "node:os";
import { basename, dirname, isAbsolute, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export type ExecutionProfileTier = "throughput_fast" | "standard" | "frontier_deep";

export interface EffortEscalationPlan {
  readonly tier: ExecutionProfileTier;
  readonly taskTier: "frontier" | "throughput";
  readonly maxTurns: number;
  readonly timeoutSeconds: number;
  readonly reasoningEffort: "low" | "medium" | "high";
  readonly opencodeVariant: "fast" | "balanced" | "deep";
  readonly recommendedHarness: "claude" | "codex" | "gemini" | "opencode";
  readonly recommendedModel: string;
}

const FRONTIER_DEEP_RE =
  /(\bopenspec\/changes\/\b|\bproposal\.md\b|\bdesign\.md\b|\btasks\.md\b|\bspecs\/[a-z0-9_-]+\/spec\.md\b|\bADR-\d{4}\b|\bSTRIDE\b|\bthreat\s+model\b|\bzero-day\b|\bcritical\s+incident\b|\barchitecture\s+fixed\s+point\b|\bmulti-repo\s+convergence\b)/i;

const THROUGHPUT_FAST_RE =
  /(\bsummariz|\bsitrep\b|\bheartbeat\b|\broutine\b|\bstatus\s+card\b|\bsummary\s+slot\b|\bhygiene\b|\baudit\s+sweep\b|\bboilerplate\b|\blint\b|\bformat\b|\bseo\s+audit\b|\ba11y\s+audit\b|\bfinops\b|\bcost\s+report\b|\bchangelog\b|\breadme\b)/i;

const VISUAL_OR_MEDIA_RE =
  /(\bhyperframes\b|\bvideo\b|\bcua-driver\b|\bcomputer-use\b|\bplaywright\s+visual\b|\boklch\b|\b16-state\b|\bfigma\b)/i;

const ADVERSARIAL_OR_BACKEND_RE =
  /(\breview\b|\baudit\b|\badversarial\b|\bsecond\s+opinion\b|\bmigration\b|\bdrizzle\b|\bsql\b|\bpostgres\b|\bd1\b|\bqueue\b|\brate\s+limit\b)/i;

function computeEffortEscalationPlan(
  rawPrompt: string,
  env: Record<string, string | undefined> = process.env,
): EffortEscalationPlan {
  const wakeReason = (env.PAPERCLIP_WAKE_REASON ?? "").toLowerCase();
  const forceFrontier = env.PAPERCLIP_FORCE_FRONTIER === "1";
  const forceThroughput = env.PAPERCLIP_FORCE_THROUGHPUT === "1";

  if (
    !forceFrontier &&
    (forceThroughput ||
      wakeReason === "heartbeat_timer" ||
      wakeReason === "routine_trigger" ||
      wakeReason === "scheduled_routine" ||
      (THROUGHPUT_FAST_RE.test(rawPrompt) && rawPrompt.length < 32_000))
  ) {
    return {
      tier: "throughput_fast",
      taskTier: "throughput",
      maxTurns: 12,
      timeoutSeconds: 120,
      reasoningEffort: "low",
      opencodeVariant: "fast",
      recommendedHarness: "opencode",
      recommendedModel: "litellm/deepseek-flash",
    };
  }

  if (forceFrontier || FRONTIER_DEEP_RE.test(rawPrompt) || rawPrompt.length > 64_000) {
    const isAdversarial = ADVERSARIAL_OR_BACKEND_RE.test(rawPrompt);
    const isVisual = VISUAL_OR_MEDIA_RE.test(rawPrompt);
    return {
      tier: "frontier_deep",
      taskTier: "frontier",
      maxTurns: 35,
      timeoutSeconds: 600,
      reasoningEffort: "high",
      opencodeVariant: "deep",
      recommendedHarness: isVisual ? "gemini" : isAdversarial ? "codex" : "claude",
      recommendedModel: isVisual ? "gemini-4-hydrogen-high" : isAdversarial ? "codex" : "claude-1",
    };
  }

  return {
    tier: "standard",
    taskTier: THROUGHPUT_FAST_RE.test(rawPrompt) ? "throughput" : "frontier",
    maxTurns: 25,
    timeoutSeconds: 300,
    reasoningEffort: "medium",
    opencodeVariant: "balanced",
    recommendedHarness: VISUAL_OR_MEDIA_RE.test(rawPrompt)
      ? "gemini"
      : ADVERSARIAL_OR_BACKEND_RE.test(rawPrompt)
        ? "codex"
        : "opencode",
    recommendedModel: VISUAL_OR_MEDIA_RE.test(rawPrompt)
      ? "gemini-4-hydrogen-high"
      : ADVERSARIAL_OR_BACKEND_RE.test(rawPrompt)
        ? "codex"
        : "litellm/deepseek-v4-pro",
  };
}

const MAX_EVENTS = 200;
const MAX_STDOUT = 16 * 1024 * 1024;
const MAX_STDERR = 1024 * 1024;
const TRUNCATED = Buffer.from("\n[diagnostics truncated]\n");
const MAX_RECORD = 2 * 1024 * 1024;
const MAX_TEXT = 1024 * 1024;
const CIRCUIT_COOLDOWN_MS = 5 * 60 * 1000; // 5 minutes on 429/rate-limit

const PAPERCLIP_OPENCODE_ALIAS = "opencode-deepseek";
const PAPERCLIP_OPENCODE_MODEL = "litellm/deepseek-v4-pro";
const PAPERCLIP_OPENCODE_KEY_ENV = "FLEET_OPENCODE_DEEPSEEK_LITELLM_API_KEY";
const PAPERCLIP_OPENCODE_EXEC_ENV = "FLEET_OPENCODE_DEEPSEEK_EXECUTABLE";
const PAPERCLIP_OPENCODE_CONFIG_ENV = "FLEET_OPENCODE_DEEPSEEK_CONFIG";

const ALLOWED_MODELS = new Set([
  PAPERCLIP_OPENCODE_ALIAS,
  "codex",
  "codex-1",
  "claude",
  "claude-1",
  "claude-2",
  "claude-3",
  "deepseek",
  "deepseek-v4-pro",
  "deepseek-flash",
  "ollama",
  "hybrid-coder",
  "opencode",
  "claude-deepseek",
  "claude-ollama",
  "codex-deepseek",
  "codex-ollama",
  "gemini",
  "gemini-1",
  "gemini-4-hydrogen-high",
  "gemini-4-carbon-high",
  "gemini-4-argon-high",
  "gemini-3.8-flash-high",
]);

const SCRUB_ENV_KEYS = [
  "OPENAI_API_KEY",
  "CODEX_API_KEY",
  "CODEX_ACCESS_TOKEN",
  "OPENAI_BASE_URL",
  "ANTHROPIC_API_KEY",
  "ANTHROPIC_AUTH_TOKEN",
  "ANTHROPIC_BASE_URL",
  "CLAUDE_CODE_OAUTH_TOKEN",
  "GITHUB_ENV",
  "GITHUB_PATH",
  "GITHUB_OUTPUT",
  "GITHUB_STEP_SUMMARY",
  "GITHUB_STATE",
  "GITHUB_TOKEN",
  "GH_TOKEN",
  "ACTIONS_RUNTIME_TOKEN",
  "ACTIONS_ID_TOKEN_REQUEST_TOKEN",
  "GITHUB_ACTIONS",
] as const;

interface CircuitBreakerState {
  readonly accounts: Record<
    string,
    {
      readonly trippedAtMs: number;
      readonly cooldownUntilMs: number;
      readonly reason: string;
      readonly consecutiveFailures: number;
    }
  >;
}

interface WorkspaceHandoffPacket {
  readonly workspace: string;
  readonly updatedAt: string;
  readonly lastRuntime: string;
  readonly lastRunId: string | null;
  readonly gitHeadSha: string | null;
  readonly recentModifiedFiles: readonly string[];
  readonly lastSummaryExcerpt: string;
}

interface ParsedOutputResult {
  readonly sawTool: boolean;
  contextGraphCalls: { completed: number; failed: number };
  codexProviderUsage: Record<string, number>;
  readonly events: Array<Record<string, unknown>>;
  readonly parts: string[];
  readonly session: string | null;
  readonly failures: string[];
  readonly hitRateLimit: boolean;
}

function resolveSecret(name: string, env: Record<string, string | undefined>, home: string): string {
  if (env[name] && env[name]!.trim().length > 0) {
    return env[name]!.trim();
  }
  const secretFile = join(home, ".config", "agent-fleet", "secrets", name);
  if (existsSync(secretFile)) {
    try {
      const val = readFileSync(secretFile, "utf8").trim();
      if (val) return val;
    } catch {
      // ignore
    }
  }
  const envFile = join(home, ".config", "paperclip", "deepseek.env");
  if (existsSync(envFile)) {
    try {
      for (const line of readFileSync(envFile, "utf8").split(/\r?\n/)) {
        if (line.startsWith(`${name}=`)) {
          const val = line.slice(name.length + 1).trim().replace(/^['"]|['"]$/g, "");
          if (val) return val;
        }
      }
    } catch {
      // ignore
    }
  }
  try {
    const out = execFileSync("get-secret", [name], {
      env: env as NodeJS.ProcessEnv,
      encoding: "utf8",
      timeout: 5_000,
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
    return out;
  } catch {
    return "";
  }
}

function readCircuitBreaker(home: string): CircuitBreakerState {
  const cbPath = join(home, ".claw-router", "circuit-breaker.json");
  if (!existsSync(cbPath)) {
    return { accounts: {} };
  }
  try {
    const parsed = JSON.parse(readFileSync(cbPath, "utf8")) as CircuitBreakerState;
    if (!parsed || typeof parsed.accounts !== "object") {
      return { accounts: {} };
    }
    const now = Date.now();
    const activeAccounts: Record<string, CircuitBreakerState["accounts"][string]> = {};
    let prunedExpired = false;
    for (const [acct, entry] of Object.entries(parsed.accounts)) {
      if (entry && typeof entry.cooldownUntilMs === "number" && entry.cooldownUntilMs > now) {
        activeAccounts[acct] = entry;
      } else {
        prunedExpired = true;
      }
    }
    if (prunedExpired) {
      try {
        writeFileSync(cbPath, JSON.stringify({ accounts: activeAccounts }, null, 2), "utf8");
      } catch {
        // ignore write failure on read path
      }
    }
    return { accounts: activeAccounts };
  } catch {
    return { accounts: {} };
  }
}

const CLAUDE_ACCOUNT_EMAILS: Record<string, string> = {
  "claude-1": "brian@megabyte.space",
  "claude-2": "hey@megabyte.space",
  "claude-3": "blzalewski@gmail.com",
};

function isAccountCircuitOpen(home: string, candidateModel: string): boolean {
  const cb = readCircuitBreaker(home);
  const entry = cb.accounts[candidateModel];
  if (!entry) return false;
  const email = CLAUDE_ACCOUNT_EMAILS[candidateModel];
  if (email) {
    const credPath = join(home, ".claw-router", "accounts", email, ".credentials.json");
    if (existsSync(credPath)) {
      try {
        if (statSync(credPath).mtimeMs > entry.trippedAtMs) {
          return false;
        }
      } catch {
        // ignore
      }
    }
  }
  return entry.cooldownUntilMs > Date.now();
}

function recordCircuitOutcome(
  home: string,
  candidateModel: string,
  success: boolean,
  reason = "",
): void {
  const cbDir = join(home, ".claw-router");
  const cbPath = join(cbDir, "circuit-breaker.json");
  try {
    mkdirSync(cbDir, { recursive: true });
    const current = readCircuitBreaker(home);
    const nextAccounts = { ...current.accounts };
    if (success) {
      delete nextAccounts[candidateModel];
    } else {
      const prev = nextAccounts[candidateModel]?.consecutiveFailures ?? 0;
      const now = Date.now();
      const baseCooldown = /oauth|auth/i.test(reason) ? 30 * 60 * 1000 : CIRCUIT_COOLDOWN_MS;
      nextAccounts[candidateModel] = {
        trippedAtMs: now,
        cooldownUntilMs: now + baseCooldown * Math.min(4, prev + 1),
        reason: reason.slice(0, 200),
        consecutiveFailures: prev + 1,
      };
    }
    writeFileSync(cbPath, JSON.stringify({ accounts: nextAccounts }, null, 2), "utf8");
  } catch {
    // fail-soft
  }
}

function readWorkspaceHandoff(home: string, workspace: string): WorkspaceHandoffPacket | null {
  try {
    const hash = createHash("sha256").update(workspace).digest("hex").slice(0, 16);
    const file = join(home, ".openclaw", "state", "handoffs", `${hash}.json`);
    if (!existsSync(file)) return null;
    return JSON.parse(readFileSync(file, "utf8")) as WorkspaceHandoffPacket;
  } catch {
    return null;
  }
}

function writeWorkspaceHandoff(
  home: string,
  workspace: string,
  runtime: string,
  runId: string | null,
  summaryText: string,
): void {
  try {
    const handoffDir = join(home, ".openclaw", "state", "handoffs");
    mkdirSync(handoffDir, { recursive: true });
    const hash = createHash("sha256").update(workspace).digest("hex").slice(0, 16);
    let gitHeadSha: string | null = null;
    let recentModifiedFiles: string[] = [];
    if (existsSync(join(workspace, ".git"))) {
      try {
        gitHeadSha = execFileSync("git", ["rev-parse", "--short", "HEAD"], {
          cwd: workspace,
          encoding: "utf8",
          timeout: 3_000,
          stdio: ["ignore", "pipe", "ignore"],
        }).trim();
        recentModifiedFiles = execFileSync("git", ["diff", "--name-only", "HEAD~1..HEAD"], {
          cwd: workspace,
          encoding: "utf8",
          timeout: 3_000,
          stdio: ["ignore", "pipe", "ignore"],
        })
          .split(/\r?\n/)
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 15);
      } catch {
        // ignore git errors
      }
    }
    const packet: WorkspaceHandoffPacket = {
      workspace,
      updatedAt: new Date().toISOString(),
      lastRuntime: runtime,
      lastRunId: runId,
      gitHeadSha,
      recentModifiedFiles,
      lastSummaryExcerpt: summaryText.slice(0, 600),
    };
    writeFileSync(join(handoffDir, `${hash}.json`), JSON.stringify(packet, null, 2), "utf8");
  } catch {
    // fail-soft
  }
}

const SENSITIVE_TRACE_KEY_RE =
  /(?:^|[._-])(authorization|api[_-]?key|secret|password|passwd|access[_-]?token|refresh[_-]?token|bearer|cookie|private[_-]?key)(?:$|[._-])/i;
const TRACE_BEARER_RE = /\b(?:Bearer|Basic)\s+[A-Za-z0-9._~+/=-]{8,}\b/gi;
const TRACE_API_KEY_RE =
  /\b(?:sk-ant-[A-Za-z0-9_-]{8,}|sk-proj-[A-Za-z0-9_-]{8,}|sk-lf-[A-Za-z0-9_-]{6,}|pk-lf-[A-Za-z0-9_-]{6,}|phc_[A-Za-z0-9_-]{8,}|sk_live_[A-Za-z0-9_-]{8,}|ghp_[A-Za-z0-9_-]{12,}|github_pat_[A-Za-z0-9_-]{12,}|sk-[A-Za-z0-9_-]{16,})\b/g;

function scrubTracePayload(val: unknown, depth = 0): unknown {
  if (depth > 6) return "[TRUNCATED]";
  if (typeof val === "string") {
    return val.replace(TRACE_BEARER_RE, "Bearer [REDACTED]").replace(TRACE_API_KEY_RE, "[REDACTED_KEY]")
      .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, "[REDACTED_EMAIL]");
  }
  if (!val || typeof val !== "object") return val;
  if (Array.isArray(val)) return val.slice(0, 50).map((x) => scrubTracePayload(x, depth + 1));
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
    out[k] = SENSITIVE_TRACE_KEY_RE.test(k) ? "[REDACTED]" : scrubTracePayload(v, depth + 1);
  }
  return out;
}

const RTK_OBSERVATION_FIELDS = [
  "bash_tool_events", "native_truncated_bash_events", "observed_completed_bash_payloads", "missing_receipts", "confirmed_eligible_commands",
  "observed_native_bash_failures", "observed_native_bash_interruptions",
  "native_bash_failures_missing_exit_status", "native_bash_failures_missing_interrupt_status",
  "raw_bytes_observed", "presented_bytes_observed", "presentation_ms_observed",
  "native_persisted_payloads", "persisted_filtered_payloads",
] as const;

const RTK_PROVIDER_USAGE_FIELDS = [
  "observed_steps", "steps_missing_usage", "input", "output", "reasoning", "total", "cache_read", "cache_write",
] as const;

const RTK_NATIVE_ESTIMATE_FIELDS = [
  "tracked_commands", "estimated_input_tokens", "estimated_output_tokens",
  "estimated_tokens_saved", "tracked_time_ms", "oversized_excluded",
] as const;

const CODEX_PROVIDER_USAGE_FIELDS = [
  "input_tokens", "cached_input_tokens", "cache_write_input_tokens",
  "output_tokens", "reasoning_output_tokens",
] as const;

const CODEX_COMMAND_FIELDS = [
  "completed_command_events", "explicit_rtk_eligible", "raw_eligible",
  "exact_output", "failed_or_declined", "unknown",
] as const;

function traceCounters(value: unknown, fields: readonly string[]): Record<string, number> {
  if (!value || typeof value !== "object") return {};
  const data = value as Record<string, unknown>;
  return Object.fromEntries(fields.flatMap((field) => {
    const number = data[field];
    return typeof number === "number" && Number.isSafeInteger(number) && number >= 0
      ? [[field, number]] : [];
  }));
}

function traceRtkProvenance(value: unknown): Record<string, string> {
  if (!value || typeof value !== "object") return {};
  const data = value as Record<string, unknown>;
  const fields = [["policy_sha256", /^[a-f0-9]{64}$/], ["rtk_version", /^[0-9]+\.[0-9]+\.[0-9]+$/]] as const;
  return Object.fromEntries(fields.flatMap(([field, format]) => {
    const item = data[field];
    return typeof item === "string" && item.length <= 64 && format.test(item) ? [[field, item]] : [];
  }));
}

async function emitLangfuseTraceSafe(
  home: string,
  runtimeRoot: string,
  env: Record<string, string | undefined>,
  rawPayload: Record<string, unknown>,
): Promise<{ traceId: string; httpStatus: number | null; remoteAccepted: boolean | null; attempted: boolean; localStored: boolean }> {
  // Tool events and free-form failures stay in the private compute record.
  const telemetryPayload = { ...rawPayload };
  delete telemetryPayload.events;
  delete telemetryPayload.failures;
  const payload = scrubTracePayload(telemetryPayload) as Record<string, unknown>;
  const incoming = /^00-([a-f0-9]{32})-([a-f0-9]{16})-([a-f0-9]{2})$/.exec(env.TRACEPARENT ?? "");
  const parent = incoming && !/^0+$/.test(incoming[1]) && !/^0+$/.test(incoming[2]) ? incoming : null;
  const traceId = parent?.[1] ?? randomBytes(16).toString("hex");
  const spanId = randomBytes(8).toString("hex");
  const traceparent = `00-${traceId}-${spanId}-${parent?.[3] ?? "01"}`;
  const agentId = String(scrubTracePayload(env.PAPERCLIP_AGENT_ID ?? payload.requestedRuntime ?? "openclaw"));
  const baggage = Object.entries({
    company_id: env.PAPERCLIP_COMPANY_ID,
    agent_id: agentId,
    escalation_tier: payload.escalationTier ?? "standard",
  }).flatMap(([key, value]) => {
    if (typeof value !== "string" || !value || value.length > 192 || /[\r\n\uD800-\uDFFF]/u.test(value)) return [];
    return [`paperclip.${key}=${encodeURIComponent(String(scrubTracePayload(value)))}`];
  }).join(",");
  const inputTokensEst = Math.ceil(Number(payload.inputCharacters ?? 0) / 4);
  const enrichedPayload = {
    ...payload,
    traceId,
    spanId,
    traceparent,
    ...(parent ? { parentSpanId: parent[2] } : {}),
    baggage,
  };

  const spoolDir = join(home, ".agentskills", "logs");
  let localStored = false;
  try {
    mkdirSync(spoolDir, { recursive: true });
    const langfuseReceipt = { timestamp: new Date().toISOString(), ...enrichedPayload };
    const eightPillarReceipt = {
      timestamp: new Date().toISOString(),
      traceId,
      traceparent,
      pillars: {
        posthog: {
          event: "$ai_generation",
          $ai_model: payload.runtime,
          $ai_latency: payload.durationSeconds,
          estimated_input_tokens: inputTokensEst,
          $ai_is_error: payload.exitCode !== 0,
        },
        ga4: {
          event: payload.exitCode === 0 ? "agent_turn_completed" : "agent_turn_failed",
          runtime: payload.runtime,
          escalation_tier: payload.escalationTier,
        },
        gtm: {
          event: "tt_agent_turn",
          consent_mode_v2: {
            ad_storage: "denied",
            analytics_storage: "denied",
            ad_user_data: "denied",
            ad_personalization: "denied",
            security_storage: "granted",
          },
        },
        sentry:
          payload.exitCode !== 0
            ? { level: "error", fingerprint: ["openclaw-fleet", String(payload.runtime ?? "default")] }
            : null,
      },
    };
    const journalPath = join(runtimeRoot, "control-plane", "rtk-telemetry-journal.mjs");
    // Partial RTK overrides may supply only hooks or metrics.
    const journalUrl = existsSync(journalPath) ? pathToFileURL(journalPath)
      : new URL(existsSync(new URL("./rtk-telemetry-journal.mjs", import.meta.url))
        ? "./rtk-telemetry-journal.mjs" : "../rtk-telemetry-journal.mjs", import.meta.url);
    const storage = await import(journalUrl.href);
    const append = env.EMDASH_RTK_TELEMETRY_JOURNAL === "1"
      ? storage.appendTelemetryReceipts : storage.appendLegacyTelemetry;
    append(spoolDir, [
      { stream: "langfuse", receipt: langfuseReceipt },
      { stream: "eight-pillar", receipt: eightPillarReceipt },
    ]);
    localStored = true;
  } catch {
    // ignore spool write error
  }

  function collector(base: string, suffix: string) {
    const url = new URL(base);
    const local = url.protocol === "http:" && ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname);
    if ((!local && url.protocol !== "https:") || url.username || url.password || url.search || url.hash)
      throw new TypeError("Invalid telemetry collector");
    const mount = url.pathname.replace(/\/+$/, "");
    url.pathname = mount.endsWith(suffix.replace(/\/$/, "")) ? mount + (suffix.endsWith("/") ? "/" : "") : mount + suffix;
    return url.href;
  }
  const publicKey = resolveSecret("LANGFUSE_PUBLIC_KEY", env, home);
  const secretKey = resolveSecret("LANGFUSE_SECRET_KEY", env, home);
  const host = env.LANGFUSE_HOST || "https://us.cloud.langfuse.com";
  const durationMs = Math.max(1, Math.round(Number(payload.durationSeconds ?? 0) * 1000));
  const endedAt = Date.now();
  const endNano = String(BigInt(endedAt) * 1_000_000n);
  const startNano = String(BigInt(Math.max(0, endedAt - durationMs)) * 1_000_000n);
  const attempted = Boolean(publicKey && secretKey);
  let httpStatus: number | null = null;
  let remoteAccepted: boolean | null = null;
  if (attempted) {
    try {
      const auth = Buffer.from(`${publicKey}:${secretKey}`).toString("base64");
      const response = await fetch(collector(host, "/api/public/otel/v1/traces"), {
        redirect: "error",
        method: "POST",
        headers: {
          Authorization: `Basic ${auth}`,
          "Content-Type": "application/json",
          "x-langfuse-ingestion-version": "4",
          traceparent,
          baggage,
        },
        body: JSON.stringify({
          resourceSpans: [
            {
              resource: {
                attributes: [
                  { key: "service.name", value: { stringValue: "@theme.tools/telemetry-openclaw-fleet" } },
                  { key: "telemetry.sdk.language", value: { stringValue: "nodejs" } },
                ],
              },
              scopeSpans: [
                {
                  scope: { name: "@theme.tools/telemetry/langfuse-v4-otlp", version: "4.0.0" },
                  spans: [
                    {
                      traceId,
                      spanId,
                      ...(parent ? { parentSpanId: parent[2] } : {}),
                      name: `openclaw-fleet:${payload.runtime ?? "unknown"}`,
                      kind: 3,
                      startTimeUnixNano: startNano,
                      endTimeUnixNano: endNano,
                      attributes: [
                        { key: "gen_ai.operation.name", value: { stringValue: "invoke_agent" } },
                        { key: "gen_ai.provider.name", value: { stringValue: String(payload.runtime ?? "openclaw") } },
                        { key: "gen_ai.request.model", value: { stringValue: String(payload.runtime ?? "unknown") } },
                        { key: "gen_ai.agent.id", value: { stringValue: agentId } },
                        { key: "gen_ai.agent.name", value: { stringValue: String(payload.requestedRuntime ?? "openclaw") } },
                        { key: "gen_ai.conversation.id", value: { stringValue: String(payload.session ?? payload.runId ?? traceId) } },
                        { key: "fleet.prompt.input_tokens_estimate", value: { intValue: String(inputTokensEst) } },
                        { key: "paperclip.escalation_tier", value: { stringValue: String(payload.escalationTier ?? "standard") } },
                        { key: "paperclip.task_tier", value: { stringValue: String(payload.taskTier ?? "frontier") } },
                        ...Object.entries(traceCounters(payload.rtkObservations, RTK_OBSERVATION_FIELDS)).map(([key, value]) => ({
                          key: `rtk.${key}`, value: { intValue: String(value) },
                        })),
                        ...Object.entries(traceCounters(payload.codexProviderUsage, CODEX_PROVIDER_USAGE_FIELDS)).map(([key, value]) => ({
                          key: `fleet.codex_provider_usage.${key}`, value: { intValue: String(value) },
                        })),
                        ...Object.entries(traceCounters(payload.codexCommandObservations, CODEX_COMMAND_FIELDS)).map(([key, value]) => ({
                          key: `rtk.codex_command_observations.${key}`, value: { intValue: String(value) },
                        })),
                        ...Object.entries(traceCounters(payload.rtkCodexEstimates, RTK_NATIVE_ESTIMATE_FIELDS)).map(([key, value]) => ({
                          key: `rtk.codex_native_estimates.${key}`, value: { intValue: String(value) },
                        })),
                        ...Object.entries(traceRtkProvenance(payload.rtkCodexCollector)).map(([key, value]) => ({
                          key: `rtk.codex_collector.${key}`, value: { stringValue: value },
                        })),
                        ...Object.entries(traceRtkProvenance(payload.rtkProvenance)).map(([key, value]) => ({
                          key: `rtk.${key}`, value: { stringValue: value },
                        })),
                        ...Object.entries(traceCounters(payload.rtkProviderUsage, RTK_PROVIDER_USAGE_FIELDS)).map(([key, value]) => ({
                          key: `rtk.provider_usage.${key}`, value: { intValue: String(value) },
                        })),
                      ],
                      status: payload.exitCode === 0 ? { code: 1 } : { code: 2, message: "turn_failed" },
                    },
                  ],
                },
              ],
            },
          ],
        }),
        signal: AbortSignal.timeout(2_500),
      });
      httpStatus = response.status;
      if (httpStatus === 200) {
        const result = await response.json();
        if (result && typeof result === "object" && !Array.isArray(result)) {
          const partial = result.partialSuccess;
          if (Object.keys(result).length === 0) {
            remoteAccepted = true;
          } else if (Object.keys(result).length === 1 && partial && typeof partial === "object" && !Array.isArray(partial)
            && Object.keys(partial).every(key => key === "rejectedSpans" || key === "errorMessage")
            && (partial.errorMessage === undefined || typeof partial.errorMessage === "string")) {
            const rejected = partial?.rejectedSpans;
            if (rejected === undefined ||
                ((typeof rejected === "number" || typeof rejected === "string") &&
                  /^(0|[1-9][0-9]*)$/.test(String(rejected)))) {
              remoteAccepted = rejected === undefined || String(rejected) === "0";
            }
          }
        }
      } else {
        remoteAccepted = false;
      }
    } catch {
      // 2500ms fail-open contract: never block execution on Langfuse timeout
    }
  }

  const posthogKey = resolveSecret("POSTHOG_PROJECT_API_KEY", env, home) || resolveSecret("POSTHOG_API_KEY", env, home);
  const posthogHost = env.POSTHOG_HOST || "https://us.i.posthog.com";
  if (posthogKey && posthogKey.startsWith("phc_")) {
    try {
      const distinctId = String(payload.requestedRuntime ?? "openclaw-fleet");
      const nowIso = new Date().toISOString();
      await fetch(collector(posthogHost, "/batch/"), {
        redirect: "error",
        method: "POST",
        headers: { "Content-Type": "application/json", traceparent },
        body: JSON.stringify({
          api_key: posthogKey,
          batch: [
            {
              event: "$ai_trace",
              distinct_id: distinctId,
              timestamp: nowIso,
              properties: {
                $ai_trace_id: traceId,
                $ai_latency: payload.durationSeconds,
                $ai_is_error: payload.exitCode !== 0,
                traceparent,
              },
            },
            {
              event: "$ai_span",
              distinct_id: distinctId,
              timestamp: nowIso,
              properties: {
                $ai_trace_id: traceId,
                $ai_span_id: spanId,
                $ai_parent_id: traceId,
                $ai_span_name: `cr:${payload.runtime ?? "unknown"}`,
                $ai_latency: payload.durationSeconds,
                traceparent,
              },
            },
            {
              event: "$ai_generation",
              distinct_id: distinctId,
              timestamp: nowIso,
              properties: {
                $ai_trace_id: traceId,
                $ai_span_id: randomBytes(8).toString("hex"),
                $ai_parent_id: spanId,
                $ai_model: payload.runtime,
                $ai_provider: payload.requestedRuntime,
                $ai_latency: payload.durationSeconds,
                estimated_input_tokens: inputTokensEst,
                $ai_is_error: payload.exitCode !== 0,
                traceparent,
                escalation_tier: payload.escalationTier,
              },
            },
          ],
        }),
        signal: AbortSignal.timeout(2_500),
      });
    } catch {
      // 2500ms fail-open
    }
  }
  return { traceId, httpStatus, remoteAccepted, attempted, localStored };
}

function readPinnedOpenCodeConfig(path: string) {
  const contents = readFileSync(path, "utf8");
  if (!path.endsWith(".jsonc")) return JSON.parse(contents);
  // Preserve JSON strings while removing comments and trailing commas.
  const jsonc = contents.replace(/^\uFEFF/, "")
    .replace(/"(?:[^"\\]|\\.)*"|\/\/[^\r\n]*|\/\*[\s\S]*?\*\//g,
      (token) => token.startsWith('"') ? token : " ")
    .replace(/"(?:[^"\\]|\\.)*"|,[ \t\r\n]*(?=[}\]])/g, (token, offset, source) => {
      if (token.startsWith('"')) return token;
      let prior = offset - 1;
      while (prior >= 0 && /[ \t\r\n]/.test(source[prior])) prior -= 1;
      // Empty containers and missing values remain invalid after normalization.
      return prior >= 0 && /["}\]0-9el]/.test(source[prior]) ? "" : token;
    });
  return JSON.parse(jsonc);
}

function deriveContextGraphBinding(
  skillsRoot: string,
  workspace: string | undefined,
  request: string | undefined,
): string | undefined {
  if (request === undefined) return undefined;
  if (request.length > 16384 || !workspace) throw new Error("Invalid host graph binding request");
  const input = JSON.parse(request);
  if (!input || typeof input !== "object" || Array.isArray(input) ||
      Object.keys(input).length !== 4 ||
      ["binary", "statePath", "taskId", "repoId"].some((key) =>
        typeof input[key] !== "string" || !input[key] || input[key].includes("\0")) ||
      !isAbsolute(input.binary) || !isAbsolute(input.statePath)) {
    throw new Error("Invalid host graph binding request");
  }
  return execFileSync(process.execPath, [
    "--experimental-strip-types", join(skillsRoot, "bin", "context-graph-query.ts"),
    "--binding", input.binary, input.statePath, input.taskId, input.repoId, workspace,
  ], { cwd: workspace, encoding: "utf8", timeout: 30000, maxBuffer: 32768, stdio: ["ignore", "pipe", "pipe"] }).trim();
}

function contextGraphOptions(
  skillsRoot: string,
  workspace: string | undefined,
  raw: string | undefined,
  format: "codex" | "claude" | "opencode" = "codex",
): string[] {
  if (raw === undefined) return [];
  if (raw.length > 32768) throw new Error("Host graph binding exceeds the size limit");
  const binding = JSON.parse(raw);
  const keys = ["node", "binary", "statePath", "taskId", "checkpointId", "repoId", "checkout"];
  if (!binding || Object.keys(binding).length !== keys.length ||
      keys.some((key) => typeof binding[key] !== "string" || !binding[key] || binding[key].includes("\0"))) {
    throw new Error("Invalid host context graph binding");
  }
  if (["node", "binary", "statePath", "checkout"].some((key) => !isAbsolute(binding[key]))) {
    throw new Error("Host context graph paths must be absolute");
  }
  if (!workspace || realpathSync(workspace) !== realpathSync(binding.checkout)) {
    throw new Error("Host context graph binding does not match the worker checkout");
  }
  const adapter = join(skillsRoot, "bin", "context-graph-mcp.ts");
  if (!existsSync(adapter)) throw new Error("Context graph adapter is absent from the skills checkout");
  const args = ["--experimental-strip-types", adapter, ...keys.slice(1).map((key) => binding[key])];
  if (format === "opencode") {
    return [JSON.stringify({ mcp: {
      checkpoint_graph: { type: "local", command: [binding.node, ...args], enabled: true, timeout: 65000 },
    } })];
  }
  if (format === "claude") {
    return [JSON.stringify({ mcpServers: {
      "checkpoint-graph": { type: "stdio", command: binding.node, args },
    } })];
  }
  return [
    "-c", `mcp_servers.codebase-memory={command=${JSON.stringify(binding.binary)},enabled=false}`,
    "-c", `mcp_servers.checkpoint-graph.command=${JSON.stringify(binding.node)}`,
    "-c", `mcp_servers.checkpoint-graph.args=${JSON.stringify(args)}`,
    "-c", `mcp_servers.checkpoint-graph.cwd=${JSON.stringify(binding.checkout)}`,
    "-c", "mcp_servers.checkpoint-graph.tool_timeout_sec=65",
  ];
}

function buildCommand(
  providerModel: string,
  home: string,
  skillsRoot: string,
  graphRuntimeRoot: string,
  systemPromptFile: string | null,
  baseEnv: Record<string, string | undefined>,
  maxTurns: number,
  opencodeVariant: string,
): { readonly cmd: string[]; readonly usesPromptFileFlag: boolean; readonly runEnv: Record<string, string | undefined> } {
  const runEnv: Record<string, string | undefined> = { ...baseEnv };
  const graphBinding = runEnv.EMDASH_CONTEXT_GRAPH_BINDING;
  delete runEnv.EMDASH_CONTEXT_GRAPH_BINDING;
  const graphRequest = runEnv.EMDASH_CONTEXT_GRAPH_REQUEST;
  delete runEnv.EMDASH_CONTEXT_GRAPH_REQUEST;
  const graphSocket = runEnv.EMDASH_CONTEXT_GRAPH_SOCKET;
  delete runEnv.EMDASH_CONTEXT_GRAPH_SOCKET;
  const crBin = existsSync(join(home, ".local", "bin", "cr")) ? join(home, ".local", "bin", "cr") : "cr";
  const codexBin = existsSync(join(home, ".local", "bin", "codex"))
    ? join(home, ".local", "bin", "codex")
    : "codex";
  const opencodeWrapper = join(skillsRoot, "bin", "opencode-deepseek.sh");
  const fleetMcpConfig = join(home, ".openclaw", "fleet-mcp-config.json");
  const contextServer = runEnv.EMDASH_CLAUDE_CONTEXT_SERVER;
  delete runEnv.EMDASH_CLAUDE_CONTEXT_SERVER;

  if (graphBinding !== undefined && graphRequest !== undefined) throw new Error("Specify one host context graph binding source");
  if (graphSocket !== undefined && (!isAbsolute(graphSocket) || graphSocket.includes("\0") || !runEnv.AI_RUN_WORKSPACE ||
    graphBinding !== undefined || graphRequest !== undefined || !["codex", "codex-1", "claude-deepseek"].includes(providerModel))) {
    throw new Error("Host graph socket requires one absolute endpoint on a supported route");
  }
  const binding = graphBinding ?? deriveContextGraphBinding(graphRuntimeRoot, runEnv.AI_RUN_WORKSPACE, graphRequest);

  function claudeMcpArgs() {
    const configs = existsSync(fleetMcpConfig) ? [fleetMcpConfig] : [];
    const restrictions = [];
    if (binding !== undefined || graphSocket !== undefined) {
      const servers = configs.length ? JSON.parse(readFileSync(fleetMcpConfig, "utf8")).mcpServers ?? {} : {};
      const names = Object.keys(servers);
      if (names.some((name) => /^(checkpoint[-_]graph|codebase[-_]memory(?:[-_]mcp)?)$/i.test(name))) {
        throw new Error("Fleet MCP config already declares a graph server");
      }
      if (contextServer !== undefined) {
        if (names.some((name) => /^context[-_]mode(?:[-_]evidence)?$/i.test(name))) {
          throw new Error("Fleet MCP config already declares a Context Mode server");
        }
        const pinnedDigest = "2e2069d61962a231d19d340beb82b94ccf2de13ec527455987e5cff10d6223b2";
        if (!isAbsolute(contextServer) || !runEnv.AI_RUN_LOG_DIR
          || realpathSync(contextServer) !== contextServer
          || !statSync(contextServer).isFile()
          || createHash("sha256").update(readFileSync(contextServer)).digest("hex") !== pinnedDigest) {
          throw new Error("Guarded Claude requires the pinned Context Mode 2.2.4 server");
        }
        const dataDir = join(realpathSync(runEnv.AI_RUN_LOG_DIR), "context-mode");
        mkdirSync(dataDir, { recursive: true, mode: 0o700 });
        const store = statSync(dataDir);
        if (realpathSync(dataDir) !== dataDir || !store.isDirectory()
          || store.uid !== process.getuid?.() || (store.mode & 0o077) !== 0) {
          throw new Error("Guarded Claude requires a private Context Mode data directory");
        }
        const name = "context-mode-evidence";
        configs.push(JSON.stringify({ mcpServers: {
          [name]: { type: "stdio", command: process.execPath, args: [contextServer, "--agent", "claude-code"],
            env: { CONTEXT_MODE_DATA_DIR: dataDir } },
        } }));
        restrictions.push("--disallowedTools", ["ctx_execute", "ctx_batch", "ctx_index", "ctx_resume", "ctx_doctor",
          "ctx_upgrade", "ctx_purge"].map((tool) => `mcp__${name}__${tool}`).join(","));
      }
    }
    if (graphSocket !== undefined) {
      const bridge = join(graphRuntimeRoot, "bin", "context-graph-socket.mjs");
      if (!existsSync(bridge)) throw new Error("Host graph socket bridge is unavailable");
      configs.push(JSON.stringify({ mcpServers: {
        "checkpoint-graph": { type: "stdio", command: process.execPath, args: [bridge, graphSocket] },
      } }));
    } else {
      configs.push(...contextGraphOptions(graphRuntimeRoot, runEnv.AI_RUN_WORKSPACE, binding, "claude"));
    }
    return configs.length ? ["--strict-mcp-config", "--mcp-config", ...configs, ...restrictions] : ["--strict-mcp-config"];
  }

  if (providerModel === "codex" || providerModel === "codex-1") {
    const cmd = [
      crBin,
      "--provider",
      "codex",
      "exec",
      ...(graphSocket === undefined ? contextGraphOptions(graphRuntimeRoot, runEnv.AI_RUN_WORKSPACE, binding) : [
        "-c", `mcp_servers.codebase-memory={command=${JSON.stringify(process.execPath)},enabled=false}`,
        "-c", `mcp_servers.checkpoint-graph.command=${JSON.stringify(process.execPath)}`,
        "-c", `mcp_servers.checkpoint-graph.args=${JSON.stringify([join(graphRuntimeRoot, "bin", "context-graph-socket.mjs"), graphSocket])}`,
        "-c", "mcp_servers.checkpoint-graph.tool_timeout_sec=65",
      ]),
      "--json",
      "--skip-git-repo-check",
      "--dangerously-bypass-approvals-and-sandbox",
      "-",
    ];
    return { cmd, usesPromptFileFlag: false, runEnv };
  }

  if (providerModel === "codex-deepseek" || providerModel === "codex-ollama") {
    const litellmKey =
      resolveSecret("LITELLM_API_KEY", runEnv, home) ||
      resolveSecret("DEEPSEEK_API_KEY", runEnv, home);
    if (litellmKey) {
      runEnv.LITELLM_API_KEY = litellmKey;
    }
    const targetModel = providerModel === "codex-ollama" ? "hybrid-coder" : "deepseek-chat";
    const cmd = [
      codexBin,
      "exec",
      "--json",
      "--skip-git-repo-check",
      "--dangerously-bypass-approvals-and-sandbox",
      "-c",
      'model_provider="litellm"',
      "-c",
      'model_providers.litellm.name="LiteLLM"',
      "-c",
      'model_providers.litellm.base_url="https://llm.megabyte.space/v1"',
      "-c",
      'model_providers.litellm.env_key="LITELLM_API_KEY"',
      "-c",
      'model_providers.litellm.wire_api="responses"',
      "-m",
      targetModel,
      "-",
    ];
    return { cmd, usesPromptFileFlag: false, runEnv };
  }

  if (
    providerModel === "claude" ||
    providerModel === "claude-1" ||
    providerModel === "claude-2" ||
    providerModel === "claude-3"
  ) {
    runEnv.CLAUDE_CODE_DISABLE_UNKNOWN_MODEL_WINDOW_ENFORCEMENT = "1";
    const accountArgs =
      providerModel === "claude" ? ["--provider", "claude"] : [`@${providerModel}`, "--provider", "claude"];
    const mcpArgs = claudeMcpArgs();
    const cmd = [
      crBin,
      ...accountArgs,
      "-p",
      "--output-format",
      "stream-json",
      "--verbose",
      "--dangerously-skip-permissions",
      "--max-turns",
      String(maxTurns),
      ...mcpArgs,
    ];
    if (systemPromptFile && existsSync(systemPromptFile)) {
      cmd.push("--append-system-prompt-file", resolve(systemPromptFile));
    }
    return { cmd, usesPromptFileFlag: true, runEnv };
  }

  if (providerModel === "claude-deepseek" || providerModel === "claude-ollama") {
    runEnv.CLAUDE_CODE_DISABLE_UNKNOWN_MODEL_WINDOW_ENFORCEMENT = "1";
    const backendTag = providerModel === "claude-ollama" ? "@ollama" : "@deepseek";
    const mcpArgs = claudeMcpArgs();
    const cmd = [
      crBin,
      backendTag,
      "--provider",
      "claude",
      "-p",
      "--output-format",
      "stream-json",
      "--verbose",
      "--dangerously-skip-permissions",
      "--max-turns",
      String(maxTurns),
      ...mcpArgs,
    ];
    if (systemPromptFile && existsSync(systemPromptFile)) {
      cmd.push("--append-system-prompt-file", resolve(systemPromptFile));
    }
    return { cmd, usesPromptFileFlag: true, runEnv };
  }

  if (providerModel.startsWith("gemini")) {
    const agyModel =
      providerModel === "gemini" || providerModel === "gemini-1"
        ? "gemini-4-hydrogen-high"
        : providerModel;
    const agyBin = existsSync(join(home, ".local", "bin", "agy"))
      ? join(home, ".local", "bin", "agy")
      : "agy";
    const cmd = [
      agyBin,
      "--model",
      agyModel,
      "--output-format",
      "stream-json",
      "--dangerously-skip-permissions",
    ];
    return { cmd, usesPromptFileFlag: false, runEnv };
  }

  if (providerModel === "ollama" || providerModel === "hybrid-coder") {
    const cmd = [opencodeWrapper, "run", "--format", "json", "-m", "litellm/hybrid-coder"];
    return { cmd, usesPromptFileFlag: false, runEnv };
  }

  const namedTier = providerModel === "deepseek-v4-pro" || providerModel === "deepseek-flash";
  const gatewayKey = namedTier || providerModel === "opencode" || opencodeVariant === "deep"
    ? resolveSecret("LITELLM_API_KEY", runEnv, home)
    : "";
  if (gatewayKey) runEnv.LITELLM_API_KEY = gatewayKey;
  const defaultModel = gatewayKey
    ? `litellm/${namedTier ? providerModel : "deepseek-v4-pro"}`
    : "deepseek/deepseek-chat";
  const cmd = [opencodeWrapper, "run", "--format", "json", "-m", defaultModel];
  return { cmd, usesPromptFileFlag: false, runEnv };
}

function parseOutputStream(rawStdout: string): ParsedOutputResult {
  const events: Array<Record<string, unknown>> = [];
  const parts: string[] = [];
  const failures: string[] = [];
  const contextGraphCalls = { completed: 0, failed: 0 };
  const claudeGraphCalls = new Map<string, boolean>();
  const seenOpenCodeGraphCalls = new Set<string>();
  // A tool invalidates pre-action narration. Only text after the last tool can answer.
  let inDelta = false;
  let replyBytes = 0;
  let sawTool = false;
  function resetReply() {
    inDelta = false;
    parts.length = 0;
    replyBytes = 0;
  }
  function observeTool() {
    sawTool = true;
    resetReply();
  }
  function appendReply(value: unknown, delta = false) {
    if (typeof value !== "string") {
      failures.push("CLI reply text is not a string");
      return;
    }
    if (!delta && !value.trim()) return;
    const extend = delta && inDelta;
    replyBytes += Buffer.byteLength(value) + (parts.length && !extend ? 1 : 0);
    if (replyBytes > MAX_TEXT) {
      failures.push("CLI reply exceeds text limit");
      return;
    }
    if (extend) parts[parts.length - 1] += value;
    else parts.push(value);
    inDelta = delta;
  }
  let session: string | null = null;
  let codexProviderUsage: Record<string, number> = {};
  let hitRateLimit = false;

  let records = 0;
  for (const [raw] of rawStdout.matchAll(/[^\n]+/g)) {
    const line = raw.endsWith("\r") ? raw.slice(0, -1) : raw;
    if (++records > 100_000) {
      failures.push("CLI exceeded event count");
      observeTool();
      break;
    }
    if (!line) continue;
    if (Buffer.byteLength(line) > MAX_RECORD) {
      failures.push("CLI event exceeds record limit");
      break;
    }
    let item: Record<string, unknown>;
    try {
      const parsed = JSON.parse(line);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) continue;
      item = parsed as Record<string, unknown>;
    } catch {
      if (line.trimStart().startsWith("{")) {
        failures.push("Malformed CLI event");
        observeTool(); // The lost event may have described a tool execution.
        break;
      }
      continue;
    }

    const kind = String(item.type ?? item.event ?? "");
    if ((kind === "assistant" || kind === "user") && item.message && typeof item.message === "object") {
      const content = (item.message as Record<string, unknown>).content;
      if (Array.isArray(content)) {
        for (const block of content) {
          if (!block || typeof block !== "object") continue;
          if (kind === "assistant" && block.type === "tool_use" &&
              block.name === "mcp__checkpoint-graph__query_checkpoint_graph" &&
              typeof block.id === "string" && !claudeGraphCalls.has(block.id)) {
            claudeGraphCalls.set(block.id, false);
          }
          if (kind === "user" && block.type === "tool_result" &&
              typeof block.tool_use_id === "string" && claudeGraphCalls.get(block.tool_use_id) === false) {
            claudeGraphCalls.set(block.tool_use_id, true);
            if (block.is_error === true) contextGraphCalls.failed += 1;
            else contextGraphCalls.completed += 1;
          }
        }
      }
    }
    if (kind === "thread.started" || kind === "init") {
      const initObj =
        item.init && typeof item.init === "object" ? (item.init as Record<string, unknown>) : {};
      session =
        String(
          item.thread_id ??
            item.session_id ??
            item.conversation_id ??
            initObj.conversation_id ??
            session ??
            "",
        ) || session;
    }
    if (kind === "step_update") {
      const su =
        item.step_update && typeof item.step_update === "object"
          ? (item.step_update as Record<string, unknown>)
          : item;
      const stepType = String(su.step_type ?? "");
      const stepState = String(su.state ?? su.status ?? "");
      if (stepType === "PLANNER_RESPONSE" || stepType === "agent_response") {
        if (stepType === "agent_response" || stepState === "DONE") {
          appendReply(su.text_delta ?? su.content ?? "", su.text_delta !== undefined);
        }
      }
    }
    if (kind === "item.started" || kind === "item.completed") {
      const record =
        item.item && typeof item.item === "object" ? (item.item as Record<string, unknown>) : {};
      const recType = String(record.type ?? "");
      if (kind === "item.started") {
        if (["command_execution", "mcp_tool_call", "web_search", "file_change"].includes(recType)) observeTool();
        continue;
      }
      if (recType === "mcp_tool_call" && record.server === "checkpoint-graph" && record.tool === "query_checkpoint_graph") {
        if (record.status === "completed") contextGraphCalls.completed += 1;
        if (record.status === "failed") contextGraphCalls.failed += 1;
      }
      if (recType === "agent_message") {
        appendReply(record.text);
      }
      if (
        recType === "command_execution" ||
        recType === "mcp_tool_call" ||
        recType === "web_search" ||
        recType === "file_change"
      ) {
        observeTool();
      }
      if (recType === "command_execution" && events.length < MAX_EVENTS) {
        events.push({
          command: "[native command; contents private]",
          exitCode: record.exit_code,
        });
      }
    }
    if (kind === "turn.completed") {
      codexProviderUsage = traceCounters(item.usage, CODEX_PROVIDER_USAGE_FIELDS);
    }
    if ((kind === "turn.completed" || kind === "result" || kind === "step_finish") && events.length < MAX_EVENTS) {
      const partObj =
        item.part && typeof item.part === "object" ? (item.part as Record<string, unknown>) : {};
      const usageRaw = item.usage ?? partObj.tokens;
      if (usageRaw && typeof usageRaw === "object" && !Array.isArray(usageRaw)) {
        const cleanUsage: Record<string, number> = {};
        for (const [k, v] of Object.entries(usageRaw as Record<string, unknown>)) {
          if (typeof v === "number" && Number.isFinite(v)) {
            cleanUsage[k] = v;
          }
        }
        events.push({ usage: cleanUsage });
      }
    }
    if (item.is_api_error_message || item.error) {
      const errStr = String(item.error ?? "api_error");
      if (/429|rate.?limit|quota|exhausted|authentication_failed|oauth|usage limit|overloaded/i.test(errStr)) {
        hitRateLimit = true;
      }
      failures.push(`CLI API error: ${errStr}`);
      continue;
    }
    if (kind === "result") {
      if (item.subtype === "error_max_turns" || item.terminal_reason === "max_turns") {
        failures.push("CLI reached the provider turn limit");
        continue;
      }
      if (item.is_error || item.terminal_reason === "api_error" || String(item.subtype ?? "").startsWith("error_")) {
        const errRes = String(item.result ?? "").trim();
        if (/429|rate.?limit|quota|exhausted|failed to authenticate|oauth session expired|usage limit|overloaded/i.test(errRes)) {
          hitRateLimit = true;
        }
        failures.push(`CLI reported an error result: ${errRes.slice(0, 160)}`);
        if (typeof item.session_id === "string") session = item.session_id;
        continue;
      }
      const resObj = item.result;
      if (resObj && typeof resObj === "object" && !Array.isArray(resObj)) {
        const rec = resObj as Record<string, unknown>;
        if ((item.event === "result" || rec.status !== undefined) && rec.status !== "SUCCESS") {
          failures.push("CLI reported an unsuccessful final status");
        } else if (item.event === "result" || rec.response !== undefined) {
          resetReply();
          appendReply(rec.response);
        }
        session = String(rec.conversation_id ?? item.session_id ?? session ?? "") || session;
      } else {
        if (typeof resObj !== "string") {
          failures.push("CLI result is not text");
          continue;
        }
        const resStr = resObj;
        if (/^(Failed to authenticate:|API Error:\s*Request rejected|API Error:\s*\d{3}\b)/i.test(resStr.trim())) {
          if (/429|rate.?limit|quota|failed to authenticate|oauth/i.test(resStr)) hitRateLimit = true;
          failures.push(`CLI returned upstream error string: ${resStr.slice(0, 160)}`);
          continue;
        }
        if (resStr.trim()) {
          resetReply();
          appendReply(resStr);
        }
        if (typeof item.session_id === "string") session = item.session_id;
      }
    }
    if (kind === "error" || kind === "turn.failed") {
      const errMsg = String(item.message ?? item.error ?? "");
      if (/429|rate.?limit|quota|exhausted|failed to authenticate|oauth|usage limit/i.test(errMsg)) {
        hitRateLimit = true;
      }
      if (kind === "turn.failed" || !/(Heads up:|Reconnecting)/i.test(errMsg)) {
        failures.push("CLI reported a failure event");
      }
    }
    if (kind === "assistant") {
      const msgObj =
        item.message && typeof item.message === "object"
          ? (item.message as Record<string, unknown>)
          : {};
      const contentList = Array.isArray(msgObj.content) ? msgObj.content : [];
      for (const block of contentList) {
        if (!block || typeof block !== "object") continue;
        const b = block as Record<string, unknown>;
        if (b.type === "text") {
          appendReply(b.text);
        } else if (b.type === "tool_use") {
          observeTool();
        }
      }
      if (typeof item.session_id === "string") session = item.session_id;
    }
    if (kind === "tool_use") {
      observeTool();
      const partObj =
        item.part && typeof item.part === "object" ? (item.part as Record<string, unknown>) : {};
      const stateObj =
        partObj.state && typeof partObj.state === "object"
          ? (partObj.state as Record<string, unknown>)
          : {};
      if (partObj.tool === "checkpoint_graph_query_checkpoint_graph" &&
          typeof partObj.id === "string" && !seenOpenCodeGraphCalls.has(partObj.id) &&
          (stateObj.status === "completed" || stateObj.status === "error")) {
        seenOpenCodeGraphCalls.add(partObj.id);
        if (stateObj.status === "error") contextGraphCalls.failed += 1;
        else contextGraphCalls.completed += 1;
      }
      const toolName = String(stateObj.title ?? partObj.tool ?? "tool_use").slice(0, 80);
      if (events.length < MAX_EVENTS) {
        events.push({ command: `[opencode tool: ${toolName}]`, exitCode: 0 });
      }
      if (typeof item.sessionID === "string") session = item.sessionID;
    }
    if (kind === "text") {
      const partObj =
        item.part && typeof item.part === "object" ? (item.part as Record<string, unknown>) : {};
      appendReply(partObj.text);
      if (typeof item.sessionID === "string") session = item.sessionID;
    }
  }

  return { events, parts, session, sawTool, failures, hitRateLimit, codexProviderUsage, contextGraphCalls };
}

function runSubprocessWithTimeout(
  cmd: string[],
  cwd: string,
  env: Record<string, string | undefined>,
  stdinPayload: string,
  timeoutSec: number,
  stderrFile: string,
): Promise<{ readonly code: number; readonly stdout: string; readonly incomplete?: string }> {
  return new Promise((resolvePromise) => {
    const child = spawn(cmd[0]!, cmd.slice(1), {
      cwd,
      env: env as NodeJS.ProcessEnv,
      stdio: ["pipe", "pipe", "pipe"],
      detached: true,
    });

    const stdoutChunks: Buffer[] = [];
    const stderrChunks: Buffer[] = [];
    let settled = false;

    const killChildGroup = () => {
      if (!child.pid) return;
      try {
        process.kill(-child.pid, "SIGTERM");
      } catch {
        // ignore
      }
      setTimeout(() => {
        if (!child.pid) return;
        try {
          process.kill(-child.pid, "SIGKILL");
        } catch {
          // ignore
        }
      }, 1_500).unref();
    };

    let stdoutBytes = 0;
    let stderrBytes = 0;
    let recordBytes = 0;
    let truncated = false;
    function diagnostic(chunk: Buffer) {
      if (settled || truncated) return;
      const room = MAX_STDERR - stderrBytes;
      stderrChunks.push(chunk.subarray(0, room));
      stderrBytes += Math.min(chunk.length, room);
      truncated = chunk.length > room;
    }

    function finish(code: number, incomplete?: string) {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try {
        const data = Buffer.concat(stderrChunks);
        if (truncated) TRUNCATED.copy(data, MAX_STDERR - TRUNCATED.length);
        writeFileSync(stderrFile, data, { mode: 0o600 });
      } catch {}
      if (incomplete) {
        killChildGroup();
        resolvePromise({ code, stdout: "", incomplete });
        return;
      }
      try {
        const stdout = new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(stdoutChunks));
        resolvePromise({ code, stdout });
      } catch {
        resolvePromise({ code: 1, stdout: "", incomplete: "CLI output is not UTF-8" });
      }
    }

    const timer = setTimeout(() => finish(124, "CLI exceeded run deadline"),
      Math.max(1, Math.floor(timeoutSec * 1000)));
    child.stdout.on("data", (chunk: Buffer) => {
      if (settled) return;
      stdoutBytes += chunk.length;
      if (stdoutBytes > MAX_STDOUT) return finish(1, "CLI exceeded output limit");
      let start = 0;
      while (start < chunk.length) {
        const newline = chunk.indexOf(10, start);
        const end = newline === -1 ? chunk.length : newline;
        recordBytes += end - start;
        if (recordBytes > MAX_RECORD + 1 || (newline !== -1 && recordBytes > MAX_RECORD &&
            (end > start ? chunk[end - 1] : stdoutChunks.at(-1)?.at(-1)) !== 13)) {
          return finish(1, "CLI event exceeds record limit");
        }
        if (newline === -1) break;
        recordBytes = 0;
        start = newline + 1;
      }
      stdoutChunks.push(chunk);
    });
    child.stderr.on("data", diagnostic);
    child.on("error", (err) => {
      diagnostic(Buffer.from(String(err)));
      finish(1, child.pid ? "CLI process failed" : undefined);
    });
    child.on("close", (code, signal) => {
      if (recordBytes > MAX_RECORD) return finish(1, "CLI event exceeds record limit");
      finish(code ?? 1, signal ? "CLI exited by signal" : undefined);
    });

    // Early launcher exits can close stdin before the prompt is written.
    // The child error/close handlers own the attempt result and retry decision.
    child.stdin.on("error", () => {});
    if (stdinPayload) {
      child.stdin.write(stdinPayload);
    }
    child.stdin.end();
  });
}

async function main(): Promise<number> {
  let providerModel = "codex";
  let systemPromptFile: string | null = null;
  const argv = process.argv.slice(2);
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--provider-model" && argv[i + 1]) {
      providerModel = argv[++i]!;
    } else if (argv[i] === "--system-prompt-file" && argv[i + 1]) {
      systemPromptFile = argv[++i]!;
    }
  }
  if (!ALLOWED_MODELS.has(providerModel)) {
    process.stderr.write(`Unsupported --provider-model: ${providerModel}\n`);
    return 2;
  }

  const strictOpenCode = providerModel === PAPERCLIP_OPENCODE_ALIAS;
  const scopedGatewayKey = strictOpenCode ? process.env[PAPERCLIP_OPENCODE_KEY_ENV]?.trim() : undefined;
  const strictExecutable = strictOpenCode ? process.env[PAPERCLIP_OPENCODE_EXEC_ENV] ?? "" : "";
  const strictConfig = strictOpenCode ? process.env[PAPERCLIP_OPENCODE_CONFIG_ENV] ?? "" : "";
  let strictProfileReady = false;
  if (strictOpenCode && isAbsolute(strictExecutable) && isAbsolute(strictConfig)) {
    try {
      accessSync(strictExecutable, constants.X_OK);
      accessSync(strictConfig, constants.R_OK);
      strictProfileReady = statSync(strictExecutable).isFile() && statSync(strictConfig).isFile();
    } catch {
      // Missing or inaccessible operator pins must stop the strict route.
    }
  }
  const rawPrompt = readFileSync(0, "utf8");
  const inheritedPaperclipRunId = process.env.PAPERCLIP_RUN_ID;
  const fleetCodexFileStore = process.env.EMDASH_FLEET_CODEX_MCP_FILE_STORE === "1";
  const home = homedir();
  const env: Record<string, string | undefined> = { ...process.env };
  env.PATH = [
    join(home, ".volta", "tools", "image", "node", "24.21.0", "bin"),
    join(home, ".volta", "bin"),
    join(home, ".local", "bin"),
    join(home, "ai", "tools", "bin"),
    env.PATH ?? "/usr/bin:/bin",
  ].join(":");

  delete env[PAPERCLIP_OPENCODE_KEY_ENV];
  delete env[PAPERCLIP_OPENCODE_EXEC_ENV];
  delete env[PAPERCLIP_OPENCODE_CONFIG_ENV];
  delete env.FLEET_PINNED_OPENCODE_BIN;
  delete env.EMDASH_OPENCODE_GRAPH_CONFIG;
  delete env.EMDASH_FLEET_CODEX_MCP_FILE_STORE;
  for (const key of SCRUB_ENV_KEYS) {
    delete env[key];
  }

  let workspace = env.AI_RUN_WORKSPACE || process.cwd();
  // Strict workers receive Paperclip identity and credentials from the executor.
  const socketBound = env.EMDASH_CONTEXT_GRAPH_SOCKET !== undefined;
  const legacyPaperclipPrompt = strictOpenCode || socketBound ? "" : rawPrompt;
  for (const match of legacyPaperclipPrompt.matchAll(/^(PAPERCLIP_[A-Z0-9_]+)=([^\r\n]+)$/gm)) {
    const pcKey = match[1]!;
    const pcVal = match[2]!.trim();
    if (pcKey !== "PAPERCLIP_API_KEY" && pcVal && !pcVal.startsWith("<")) {
      env[pcKey] = pcVal;
    }
  }

  if (!strictOpenCode && !socketBound && env.PAPERCLIP_RUN_ID) {
    if (!env.PAPERCLIP_API_URL || env.PAPERCLIP_API_URL.includes("swarml.ink")) {
      env.PAPERCLIP_API_URL = "http://127.0.0.1:3100";
    }
    const promptKeyPathMatch = rawPrompt.match(
      /(\/[^\s>"']+\/\.openclaw\/workspaces?\/[^\s>"']+\/paperclip-claimed-api-key[^\s>"']*\.json)/,
    );
    const candidates = [
      ...(promptKeyPathMatch ? [promptKeyPathMatch[1]!] : []),
      join(home, ".openclaw", "workspace", `paperclip-claimed-api-key-${env.PAPERCLIP_RUN_ID}.json`),
      join(home, ".openclaw", "workspace", "paperclip-claimed-api-key.json"),
      join(home, "ai", "workspace", "paperclip-claimed-api-key.json"),
    ];
    const wsRoot = join(home, ".openclaw", "workspaces");
    if (existsSync(wsRoot)) {
      try {
        for (const sub of readdirSync(wsRoot)) {
          candidates.push(join(wsRoot, sub, "paperclip-claimed-api-key.json"));
        }
      } catch {
        // ignore
      }
    }
    for (const kc of candidates) {
      if (existsSync(kc)) {
        try {
          const kp = JSON.parse(readFileSync(kc, "utf8")) as Record<string, unknown>;
          if (
            env.PAPERCLIP_AGENT_ID &&
            typeof kp.agentId === "string" &&
            kp.agentId !== env.PAPERCLIP_AGENT_ID &&
            kc !== promptKeyPathMatch?.[1]
          ) {
            continue;
          }
          const tok = kp.token ?? kp.apiKey ?? kp.PAPERCLIP_API_KEY;
          if (typeof tok === "string" && tok.trim()) {
            env.PAPERCLIP_API_KEY = tok.trim();
            break;
          }
        } catch {
          // ignore
        }
      }
    }
  }
  env.CR_NO_AUTO_REFRESH = "1";
  env.SHELL = env.SHELL || "/bin/bash";

  const escalation = computeEffortEscalationPlan(rawPrompt, env);
  let timeout = 3600.0;
  const fleetRunMatch = socketBound ? null : rawPrompt.match(/<fleet-run>([^\n]+)<\/fleet-run>/);
  const fleetRun = socketBound || fleetRunMatch !== null;
  if (socketBound) {
    const deadline = Number(env.AI_RUN_DEADLINE_EPOCH);
    delete env.AI_RUN_DEADLINE_EPOCH;
    if (!env.AI_RUN_ID || !env.AI_RUN_WORKSPACE || !isAbsolute(env.AI_RUN_WORKSPACE) ||
      !env.AI_RUN_LOG_DIR || !isAbsolute(env.AI_RUN_LOG_DIR) || !Number.isFinite(deadline) || deadline <= Date.now() / 1000) {
      throw new Error("Host graph socket requires trusted workspace, run identity, log directory and deadline");
    }
    env.AI_FLEET_REPORT = join(env.AI_RUN_LOG_DIR, "agent-report.json");
    timeout = Math.min(timeout, deadline - Date.now() / 1000);
  } else if (fleetRunMatch) {
    const run = JSON.parse(fleetRunMatch[1]!) as Record<string, unknown>;
    const candidate = resolve(String(run.workspace ?? ""));
    const logs = resolve(String(run.logdir ?? ""));
    const worktreesRoot = resolve(join(home, "ai", "worktrees"));
    const logsRoot = resolve(join(home, "ai", "logs"));
    if (!candidate.startsWith(`${worktreesRoot}/`) && candidate !== worktreesRoot) {
      throw new Error("Workspace outside ~/ai/worktrees");
    }
    if (!logs.startsWith(`${logsRoot}/`) && logs !== logsRoot) {
      throw new Error("Logdir outside ~/ai/logs");
    }
    workspace = candidate;
    env.AI_RUN_ID = String(run.runId ?? "");
    env.AI_RUN_WORKSPACE = workspace;
    env.AI_RUN_LOG_DIR = logs;
    env.AI_FLEET_REPORT = join(logs, "agent-report.json");
    if (run.deadlineEpoch !== undefined) {
      const deadline = Number(run.deadlineEpoch);
      if (!Number.isFinite(deadline)) {
        throw new Error("Run deadline must be finite");
      }
      timeout = Math.min(timeout, deadline - Date.now() / 1000);
    }
  }

  const deadlineMonotonic = performance.now() + timeout * 1000;
  const remainingSeconds = () => (deadlineMonotonic - performance.now()) / 1000;
  const selfFile = fileURLToPath(import.meta.url);
  const backendRoot = resolve(dirname(selfFile), "..", "..");
  const configuredRtkRoot = env.EMDASH_RTK_RUNTIME_ROOT;
  const bundledRtkRoot = configuredRtkRoot && isAbsolute(configuredRtkRoot) ? configuredRtkRoot : backendRoot;
  let skillsRoot = backendRoot;
  const identityPath = join(home, ".config", "agent-fleet", "machine.json");
  if (existsSync(identityPath)) {
    try {
      const identity = JSON.parse(readFileSync(identityPath, "utf8")) as { profile?: string };
      if (typeof identity.profile === "string") {
        skillsRoot = resolve(dirname(resolve(identity.profile.replace(/^~/, home))), "..");
      }
    } catch {
      // ignore
    }
  }
  if (strictOpenCode) {
    skillsRoot = bundledRtkRoot;
  } else if (!existsSync(join(skillsRoot, "bin", "opencode-deepseek.sh"))) {
    skillsRoot = join(home, "ai", "repos", "agent-skills");
  }

  const cliAttemptOutcomes = { deadline: 0, rateLimited: 0, rejectedReply: 0, acceptedReply: 0 };
  const logRoot = env.AI_RUN_LOG_DIR || join(home, "ai", "logs", "manual");
  mkdirSync(logRoot, { recursive: true, mode: 0o700 });

  const taskTier = escalation.taskTier;
  if (socketBound && !strictOpenCode && !["codex", "codex-1", "claude-deepseek"].includes(providerModel)) {
    throw new Error("Host graph socket requires Codex, Claude DeepSeek or strict OpenCode");
  }
  const taskBoundGraph = env.EMDASH_CONTEXT_GRAPH_SOCKET !== undefined ||
    env.EMDASH_CONTEXT_GRAPH_BINDING !== undefined ||
    env.EMDASH_CONTEXT_GRAPH_REQUEST !== undefined;
  if (taskBoundGraph && !strictOpenCode && !["codex", "codex-1", "claude", "claude-1", "claude-2", "claude-3", "claude-deepseek", "claude-ollama"].includes(providerModel)) {
    throw new Error("Host context graph requires a qualified Codex, Claude or OpenCode route");
  }
  let rawCandidates: string[] = [];
  if (taskBoundGraph) {
    rawCandidates = [providerModel];
  } else if (strictOpenCode) {
    rawCandidates = [PAPERCLIP_OPENCODE_ALIAS];
  } else if (["ollama", "hybrid-coder", "claude-ollama", "codex-ollama"].includes(providerModel)) {
    rawCandidates = [
      providerModel,
      "ollama",
      "claude-ollama",
      "codex-ollama",
      "claude-deepseek",
      "deepseek",
      "codex-deepseek",
      "codex",
      "claude-1",
      "claude-2",
      "claude-3",
      "gemini",
    ];
  } else if (providerModel === "opencode") {
    rawCandidates = ["opencode", "claude-deepseek", "deepseek", "codex", "claude-1", "claude-2", "gemini"];
  } else if (
    ["deepseek", "deepseek-v4-pro", "deepseek-flash", "claude-deepseek", "codex-deepseek"].includes(
      providerModel,
    )
  ) {
    rawCandidates = systemPromptFile
      ? ["claude-deepseek", "deepseek", "codex", "claude-1", "claude-2", "gemini"]
      : [providerModel, "claude-deepseek", "deepseek", "codex", "claude-1", "claude-2", "gemini"];
  } else if (taskTier === "throughput") {
    rawCandidates = [
      "claude-deepseek",
      "deepseek",
      providerModel,
      "codex",
      "claude-1",
      "claude-2",
      "claude-3",
      "gemini",
    ];
  } else {
    rawCandidates = [
      providerModel,
      "claude-1",
      "claude-2",
      "claude-3",
      "claude",
      "codex",
      "claude-deepseek",
      "codex-deepseek",
      "deepseek",
      "gemini",
    ];
  }

  // Deduplicate and filter out accounts with open circuit breakers (keeping at least 2 fallbacks)
  const deduped = Array.from(new Set(rawCandidates));
  const healthyCandidates = deduped.filter((c) => !isAccountCircuitOpen(home, c));
  const candidates = strictOpenCode || taskBoundGraph
    ? healthyCandidates
    : (healthyCandidates.length >= 2 ? healthyCandidates : deduped).slice(0, 5);
  const ordinaryRtk = !fleetRun && env.EMDASH_RTK_ENABLE === "1" && env.RTK_DISABLED !== "1";
  const logdir = ordinaryRtk ? mkdtempSync(join(logRoot, "rtk-manual-")) : logRoot;
  const receiptRunId = env.AI_RUN_ID || env.PAPERCLIP_RUN_ID || (ordinaryRtk ? basename(logdir) : undefined);
  const nowNs = `${Date.now()}${Math.floor(Math.random() * 1_000_000)}`;
  const traceFile = join(logdir, `compute-${nowNs}.json`);


  if (systemPromptFile && existsSync(systemPromptFile)) {
    try {
      const persistedPrompt = join(logdir, `system-prompt-${nowNs}.md`);
      writeFileSync(persistedPrompt, readFileSync(systemPromptFile, "utf8"), "utf8");
      systemPromptFile = persistedPrompt;
    } catch {
      // ignore
    }
  }

  // Attach compact cross-harness workspace handoff packet if available
  const priorHandoff = readWorkspaceHandoff(home, workspace);
  const handoffHeader = priorHandoff
    ? `<fleet-handoff workspace="${priorHandoff.workspace}" lastRuntime="${priorHandoff.lastRuntime}" gitHead="${priorHandoff.gitHeadSha ?? "unknown"}" recentFiles="${priorHandoff.recentModifiedFiles.join(",")}">\n`
    : "";

  let events: Array<Record<string, unknown>> = [];
  let parts: string[] = [];
  let failures: string[] = [];
  let session: string | null = null;
  let code = 1;
  let replayUnsafe = false;
  let activeModel = providerModel;
  let strictAttempted = false;
  const startedMs = performance.now();
  const rtkObservations: Record<string, number> = {};
  const rtkProviderUsage: Record<string, number> = {};
  let contextGraphCalls = { completed: 0, failed: 0 };
  let codexProviderUsage: Record<string, number> = {};
  const codexCommandObservations: Record<string, number> = {};
  const rtkCodexEstimates: Record<string, number> = {};
  let rtkCodexCollector: Record<string, string> | undefined;
  let rtkProvenance: Record<string, string> | undefined;
  function addRtkObservation(value: unknown, receipt: unknown) {
    const counts = traceCounters(value, RTK_OBSERVATION_FIELDS);
    if (!Object.keys(counts).length) return;
    const stamp = traceRtkProvenance(receipt);
    rtkProvenance = rtkProvenance === undefined ? stamp :
      Object.fromEntries(Object.entries(rtkProvenance).filter(([field, prior]) => stamp[field] === prior));
    addCounters(rtkObservations, counts, RTK_OBSERVATION_FIELDS);
  }
  function addCounters(target: Record<string, number>, value: unknown, fields: readonly string[]) {
    for (const [field, number] of Object.entries(traceCounters(value, fields))) {
      const next = (target[field] ?? 0) + number;
      if (Number.isSafeInteger(next)) target[field] = next;
    }
  }

  try {
    if (remainingSeconds() <= 0) {
      throw new Error("TimeoutError: Run deadline already expired; CLI was not launched");
    }

    const strictLauncher = join(bundledRtkRoot, "bin", "opencode-deepseek.sh");
    if (strictOpenCode && (!scopedGatewayKey || candidates.length === 0 || !existsSync(strictLauncher) || !strictProfileReady)) {
      failures.push(!scopedGatewayKey ? "OpenCode scoped LiteLLM credential is unavailable"
        : candidates.length === 0 ? "OpenCode DeepSeek route is cooling down"
        : !existsSync(strictLauncher) ? "OpenCode bundled launcher is unavailable"
        : "OpenCode executable or provider profile pin is unavailable");
    }

    for (const candidateModel of failures.length ? [] : candidates) {
      if (remainingSeconds() <= 0) {
        code = 124;
        break;
      }
      activeModel = candidateModel;
      const { cmd, usesPromptFileFlag, runEnv } = scopedGatewayKey
        ? {
            // A fixed title avoids a separate inference call and keeps task text out of session titles.
            cmd: [
              strictLauncher, "run", "--format", "json", "-m", PAPERCLIP_OPENCODE_MODEL,
              "--title", "Paperclip task",
            ],
            usesPromptFileFlag: false,
            runEnv: {
              ...env,
              LITELLM_API_KEY: scopedGatewayKey,
              FLEET_PINNED_OPENCODE_BIN: strictExecutable,
              OPENCODE_CONFIG: strictConfig,
              OPENCODE_DISABLE_PROJECT_CONFIG: "true",
            },
          }
        : buildCommand(
        candidateModel,
        home,
        skillsRoot,
        backendRoot,
        systemPromptFile,
        env,
        escalation.maxTurns,
        escalation.opencodeVariant,
      );

      delete runEnv.LANGFUSE_PUBLIC_KEY;
      delete runEnv.LANGFUSE_SECRET_KEY;

      if (strictOpenCode) {
        delete runEnv.DEEPSEEK_API_KEY;
        delete runEnv.OPENCODE_CONFIG_CONTENT;
        delete runEnv.OPENCODE_CONFIG_DIR;
        const binding = runEnv.EMDASH_CONTEXT_GRAPH_BINDING;
        const request = runEnv.EMDASH_CONTEXT_GRAPH_REQUEST;
        const socket = runEnv.EMDASH_CONTEXT_GRAPH_SOCKET;
        delete runEnv.EMDASH_CONTEXT_GRAPH_SOCKET;
        delete runEnv.EMDASH_CONTEXT_GRAPH_BINDING;
        delete runEnv.EMDASH_CONTEXT_GRAPH_REQUEST;
        if (taskBoundGraph) {
          if ([binding, request, socket].filter((value) => value !== undefined).length !== 1) {
            throw new Error("Specify one host context graph binding source");
          }
          if (socket !== undefined && (!isAbsolute(socket) || socket.includes("\0"))) {
            throw new Error("Host graph socket requires an absolute endpoint");
          }
          const servers = readPinnedOpenCodeConfig(strictConfig).mcp ?? {};
          if (Object.keys(servers).some((name) => /^(checkpoint[-_]graph|codebase[-_]memory(?:[-_]mcp)?)$/i.test(name))) {
            throw new Error("Pinned OpenCode config already declares a graph server");
          }
          if (socket !== undefined) {
            const bridge = join(backendRoot, "bin", "context-graph-socket.mjs");
            if (!existsSync(bridge)) throw new Error("Host graph socket bridge is unavailable");
            runEnv.EMDASH_OPENCODE_GRAPH_CONFIG = JSON.stringify({ mcp: {
              checkpoint_graph: { type: "local", command: [process.execPath, bridge, socket], enabled: true, timeout: 65000 },
            } });
          } else {
            const verified = binding ?? deriveContextGraphBinding(backendRoot, workspace, request);
            [runEnv.EMDASH_OPENCODE_GRAPH_CONFIG] = contextGraphOptions(backendRoot, workspace, verified, "opencode");
          }
        }
      }

      let prompt = handoffHeader ? `${handoffHeader}${rawPrompt}` : rawPrompt;
      if (systemPromptFile && !usesPromptFileFlag && existsSync(systemPromptFile)) {
        prompt = `<openclaw-policy>\n${readFileSync(systemPromptFile, "utf8")}\n</openclaw-policy>\n${prompt}`;
      }

      let runCmd = [...cmd];
      const subscriptionCodex = candidateModel === "codex" || candidateModel === "codex-1";
      if (fleetRun && fleetCodexFileStore && subscriptionCodex) {
        runCmd.splice(-1, 0, "-c", 'mcp_oauth_credentials_store="file"');
      }
      let stdinPayload = prompt;
      if (candidateModel.startsWith("gemini")) {
        if (Buffer.byteLength(prompt, "utf8") > 90_000) {
          const promptFile = join(logdir, `gemini-prompt-${Date.now()}.md`);
          writeFileSync(promptFile, prompt, "utf8");
          runCmd = [
            ...runCmd,
            "-p",
            `Read and execute the full instructions in ${promptFile} inside workspace ${workspace}.`,
          ];
        } else {
          runCmd = [...runCmd, "-p", prompt];
        }
        stdinPayload = "";
      }

      const rtkEnabled = Boolean(fleetRun && runEnv.EMDASH_RTK_ENABLE === "1" &&
        runEnv.RTK_DISABLED !== "1");
      const nativeMetrics = join(bundledRtkRoot, "control-plane", "rtk-metrics.py");
      let nativeDatabase: string | undefined;
      if (rtkEnabled && subscriptionCodex && !runEnv.RTK_DB_PATH && existsSync(nativeMetrics)) {
        try {
          const directory = mkdtempSync(join(logdir, "rtk-codex-history-"));
          const database = join(directory, "history.db");
          writeFileSync(database, "", { mode: 0o600, flag: "wx" });
          nativeDatabase = database;
          runEnv.RTK_DB_PATH = database;
        } catch {
          // Isolated accounting is optional for the command itself.
        }
      }
      const usesOpenCodeLauncher = runCmd[0] === join(skillsRoot, "bin", "opencode-deepseek.sh");
      const useRtk = usesOpenCodeLauncher && (rtkEnabled || (ordinaryRtk &&
        !runEnv.EMDASH_RTK_STORE && !runEnv.EMDASH_RTK_STORE_ROOT && !runEnv.EMDASH_RTK_PRESENT));
      if ((rtkEnabled || ordinaryRtk) && candidateModel === "claude-deepseek" &&
          !runEnv.EMDASH_RTK_STORE && !runEnv.EMDASH_RTK_CLAUDE_RECOVERY) {
        const hook = join(bundledRtkRoot, "control-plane", "rtk-claude.py");
        if (existsSync(hook)) {
          // The isolated worker does not mount Debian's /etc/alternatives for which.
          const result = spawnSync("/bin/sh", ["-c", "command -v rtk"], {
            encoding: "utf8", timeout: 1000, env: runEnv as NodeJS.ProcessEnv,
          });
          const binary = result.status === 0 ? result.stdout.trim() : "";
          if (isAbsolute(binary)) {
            runEnv.EMDASH_RTK_CLAUDE_RECEIPTS = "1";
            runEnv.EMDASH_RTK_CLAUDE_HOOK = hook;
            runEnv.EMDASH_RTK_CLAUDE_BIN = binary;
            const stamp = spawnSync(binary, ["--version"], {
              encoding: "utf8", timeout: 1000, maxBuffer: 8192, env: runEnv as NodeJS.ProcessEnv,
            });
            runEnv.EMDASH_RTK_VERSION = stamp.status === 0
              ? /^rtk ([0-9]+\.[0-9]+\.[0-9]+)$/.exec(stamp.stdout.trim())?.[1] || ""
              : "";
            runEnv.EMDASH_RTK_POLICY_SHA256 = "";
            try {
              const policy = readFileSync(join(bundledRtkRoot, "policies", "operational-prompt-hydration.md"));
              runEnv.EMDASH_RTK_POLICY_SHA256 = createHash("sha256").update(policy).digest("hex");
            } catch {
              // The missing policy digest does not affect presentation.
            }
            runEnv.EMDASH_RTK_CLAUDE_RECOVERY = join(logdir, "rtk-claude-recovery");
            runEnv.EMDASH_RTK_RUN_ID = receiptRunId || "";
            runEnv.EMDASH_RTK_RUN_SOURCE = receiptRunId && receiptRunId === env.PAPERCLIP_RUN_ID
              ? receiptRunId === inheritedPaperclipRunId ? "paperclip-process" : "paperclip-prompt"
              : env.AI_RUN_ID ? "fleet-request" : "gateway-local";
            const observationHook = [{
              matcher: "Bash",
              hooks: [{
                type: "command",
                command: 'python3 -B "$EMDASH_RTK_CLAUDE_HOOK" --rtk "$EMDASH_RTK_CLAUDE_BIN" --store-root "$EMDASH_RTK_CLAUDE_RECOVERY"',
                timeout: 8,
              }],
            }];
            runCmd.push("--settings", JSON.stringify({
              hooks: { PostToolUse: observationHook, PostToolUseFailure: observationHook },
            }));
          }
        }
      }
      // Keep the launcher and receipt reader on the same immutable release.
      const bundledLauncher = join(bundledRtkRoot, "bin", "opencode-deepseek.sh");
      const receiptRoot = usesOpenCodeLauncher && existsSync(bundledLauncher) &&
        existsSync(join(bundledRtkRoot, "control-plane", "rtk-metrics.py")) ? bundledRtkRoot : skillsRoot;
      if (usesOpenCodeLauncher) {
        runCmd[0] = join(receiptRoot, "bin", "opencode-deepseek.sh");
        if (!useRtk && receiptRoot === bundledRtkRoot) runEnv.EMDASH_RTK_ENABLE = "0";
      }
      if (useRtk) {
        if (ordinaryRtk) {
          runEnv.EMDASH_RTK_STORE_ROOT = join(logdir, "rtk-recovery");
        } else {
          runEnv.EMDASH_RTK_STORE_ROOT ||= join(logdir, "rtk-recovery");
        }
        runEnv.EMDASH_RTK_RECEIPTS = "1";
      }
      const stderrFile = join(logdir, `cli-${Date.now()}.stderr`);
      const perAttemptTimeout = Math.min(remainingSeconds(), escalation.timeoutSeconds);
      if (perAttemptTimeout <= 0) {
        code = 124;
        break;
      }
      if (strictOpenCode) strictAttempted = true;
      const procRes = await runSubprocessWithTimeout(
        runCmd,
        existsSync(workspace) ? workspace : home,
        runEnv,
        stdinPayload,
        perAttemptTimeout,
        stderrFile,
      );
      if (procRes.incomplete) {
        // The missing portion can contain tool activity. Never resend this prompt.
        replayUnsafe = true;
        code = procRes.code;
        if (code === 124) cliAttemptOutcomes.deadline++;
        else cliAttemptOutcomes.rejectedReply++;
        failures.push(`${candidateModel}: ${procRes.incomplete}`);
        break;
      }
      if (useRtk) {
        try {
          const receiptDir = mkdtempSync(join(logdir, "rtk-open-code-"));
          const transcript = join(receiptDir, "events.jsonl");
          writeFileSync(transcript, procRes.stdout, { mode: 0o600, flag: "wx" });
          const report = spawnSync("python3", ["-B",
            join(receiptRoot, "control-plane", "rtk-metrics.py"), "--opencode-events", transcript,
            "--run", receiptRunId || "fleet-run", "--profile", "fleet-open-code",
            "--harness", "opencode", "--model-route", runCmd[5] || candidateModel,
            "--project", runEnv.FLEET_PROJECT || "unknown",
          ], { encoding: "utf8", timeout: 8000, maxBuffer: 65536, env: runEnv as NodeJS.ProcessEnv });
          if (report.status === 0) {
            const metrics = JSON.parse(report.stdout);
            writeFileSync(join(receiptDir, "rtk-metrics.json"), report.stdout, { mode: 0o600, flag: "wx" });
            addRtkObservation(metrics.adapter_observations, metrics);
            addCounters(rtkProviderUsage, metrics.actual_provider_usage, RTK_PROVIDER_USAGE_FIELDS);
          }
        } catch {
          // Receipt collection must not change the command result or retry the command.
        }
      }
      if (rtkEnabled && subscriptionCodex && existsSync(nativeMetrics)) {
        try {
          const report = spawnSync("python3", ["-B", nativeMetrics, "--codex-events-stdin"], {
            input: procRes.stdout, encoding: "utf8", timeout: 8000, maxBuffer: 65536,
            env: runEnv as NodeJS.ProcessEnv,
          });
          if (report.status === 0) {
            const counts = traceCounters(JSON.parse(report.stdout), CODEX_COMMAND_FIELDS);
            if ((counts.completed_command_events ?? 0) > 0) {
              addCounters(codexCommandObservations, counts, CODEX_COMMAND_FIELDS);
            }
          }
        } catch {
          // A missing or truncated diagnostic stream cannot change the command outcome.
        }
      }
      if (nativeDatabase) {
        try {
          const report = spawnSync("python3", ["-B",
            nativeMetrics, "--database", nativeDatabase,
            "--run", receiptRunId || "fleet-run", "--profile", "fleet-codex",
            "--harness", "codex", "--model-route", candidateModel,
            "--project", runEnv.FLEET_PROJECT || "unknown",
          ], { encoding: "utf8", timeout: 8000, maxBuffer: 65536, env: runEnv as NodeJS.ProcessEnv });
          if (report.status === 0) {
            const nativeReport = JSON.parse(report.stdout);
            const estimates = traceCounters(nativeReport.rtk_estimates, RTK_NATIVE_ESTIMATE_FIELDS);
            if ((estimates.tracked_commands ?? 0) > 0) {
              addCounters(rtkCodexEstimates, estimates, RTK_NATIVE_ESTIMATE_FIELDS);
              const collector = traceRtkProvenance(nativeReport);
              rtkCodexCollector = rtkCodexCollector === undefined ? collector :
                Object.fromEntries(Object.entries(rtkCodexCollector).filter(([field, prior]) => collector[field] === prior));
            }
          }
        } catch {
          // The optional accounting cannot change the attempt result.
        }
      }
      code = procRes.code;
      const parsed = parseOutputStream(procRes.stdout);
      // A reported tool may already have changed the workspace. Avoid replaying
      // the entire prompt on a fallback when we cannot confirm its outcome.
      replayUnsafe = parsed.sawTool;

      if (code === 124) {
        cliAttemptOutcomes.deadline++;
        failures.push(`${candidateModel}: CLI exceeded run deadline`);
        if (replayUnsafe) break;
        continue;
      }

      if (taskBoundGraph) contextGraphCalls = parsed.contextGraphCalls;
      const cParts = parsed.parts;
      const upstreamErrRe = /^(Failed to authenticate:|API Error:\s*Request rejected|API Error:\s*\d{3}\b)/i;
      const validParts = cParts.filter((pt) => pt.trim().length > 0 && !upstreamErrRe.test(pt.trim()));
      const lastNonEmpty = cParts.map((pt) => pt.trim()).filter(Boolean);
      const lastIsUpstreamErr =
        lastNonEmpty.length > 0 && upstreamErrRe.test(lastNonEmpty[lastNonEmpty.length - 1]!);

      if (validParts.length > 0 && !lastIsUpstreamErr && code === 0 &&
          !parsed.hitRateLimit && parsed.failures.length === 0) {
        cliAttemptOutcomes.acceptedReply++;
        events = parsed.events;
        if (subscriptionCodex && code === 0) codexProviderUsage = parsed.codexProviderUsage;
        parts = validParts;
        session = parsed.session;
        failures = [];
        code = 0;
        recordCircuitOutcome(home, candidateModel, true);
        break;
      } else {
        if (parsed.hitRateLimit) {
          cliAttemptOutcomes.rateLimited++;
          recordCircuitOutcome(home, candidateModel, false, "429_or_quota_exhausted");
        } else {
          cliAttemptOutcomes.rejectedReply++;
        }
        failures.push(
          ...(parsed.failures.length > 0
            ? parsed.failures
            : [`${candidateModel}: CLI produced no final reply`]),
        );
        code = code || 1;
        if (replayUnsafe) break;
      }
    }

    // Ultimate HTTP fallback to DeepSeek direct API if all CLI candidates fail
    if (!replayUnsafe && !strictOpenCode && !taskBoundGraph && (code !== 0 || !parts.some((pt) => pt.trim().length > 0))) {
      const dsKey = remainingSeconds() > 0 ? resolveSecret("DEEPSEEK_API_KEY", env, home) : null;
      const httpBudgetMs = Math.floor(remainingSeconds() * 1000);
      if (httpBudgetMs <= 0) code = 124;
      if (dsKey && httpBudgetMs > 0) {
        try {
          const sysContent =
            systemPromptFile && existsSync(systemPromptFile)
              ? readFileSync(systemPromptFile, "utf8").slice(0, 16_000)
              : "You are a Paperclip autonomous specialist agent executing a task on swarml.ink. Provide a concise, concrete status and action summary.";
          const res = await fetch("https://api.deepseek.com/chat/completions", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${dsKey}`,
            },
            body: JSON.stringify({
              model: "deepseek-chat",
              temperature: 0.2,
              max_tokens: 2048,
              messages: [
                { role: "system", content: sysContent },
                { role: "user", content: rawPrompt.slice(0, 32_000) },
              ],
            }),
            signal: AbortSignal.timeout(Math.min(60_000, httpBudgetMs)),
          });
          if (!res.ok) throw new Error("Provider returned unsuccessful HTTP status");
          interface ProviderResponse {
            choices?: Array<{ message?: { content?: string } }>;
            usage?: Record<string, number>;
          }
          const respJson: ProviderResponse = await res.json();
          const dsContent = respJson.choices?.[0]?.message?.content?.trim() ?? "";
          if (dsContent) {
            activeModel = "deepseek-http-fallback";
            parts = [dsContent];
            if (respJson.usage && typeof respJson.usage === "object") {
              events = [{ usage: respJson.usage }];
            }
            failures = [];
            code = 0;
          }
        } catch (dsErr) {
          if (remainingSeconds() <= 0) code = 124;
          failures.push(
            `deepseek-http-fallback: ${dsErr instanceof Error ? dsErr.name : "Error"}`,
          );
        }
      }
    }
  } catch (err) {
    const errName = err instanceof Error ? err.message : String(err);
    failures.push(errName.startsWith("TimeoutError") ? "TimeoutError" : err instanceof Error ? err.name : "Error");
    code = errName.startsWith("TimeoutError") ? 124 : 1;
  } finally {
    let revision: string | null = null;
    try {
      revision = execFileSync("git", ["rev-parse", "HEAD"], {
        cwd: skillsRoot,
        encoding: "utf8",
        timeout: 5_000,
        stdio: ["ignore", "pipe", "ignore"],
      }).trim();
    } catch {
      revision = null;
    }

    const durationSeconds = Number(((performance.now() - startedMs) / 1000).toFixed(3));
    if (existsSync(join(logdir, "rtk-claude-recovery", "observations.jsonl"))) {
      const collector = join(bundledRtkRoot, "control-plane", "rtk_claude_observations.py");
      try {
        const result = spawnSync("python3", ["-B", collector, logdir, "--receipt"], {
          encoding: "utf8", timeout: 2500, maxBuffer: 8192, env: env as NodeJS.ProcessEnv,
        });
        if (result.status === 0) {
          const receipt = JSON.parse(result.stdout);
          addRtkObservation(receipt.adapterObservations ?? receipt, receipt.provenance);
        }
      } catch {
        // A missing or invalid receipt must not affect the run.
      }
    }

    const tracePayload = {
      adapterRevision: revision,
      adapterSha256: createHash("sha256").update(readFileSync(selfFile)).digest("hex"),
      inputCharacters: rawPrompt.length,
      runId: receiptRunId ?? null,
      runtime: strictOpenCode ? strictAttempted ? "opencode" : null : activeModel,
      ...(strictOpenCode ? { modelRoute: PAPERCLIP_OPENCODE_MODEL } : {}),
      requestedRuntime: providerModel,
      taskTier,
      escalationTier: escalation.tier,
      router: !strictOpenCode && !["deepseek", "ollama", "hybrid-coder", "opencode"].includes(activeModel),
      session,
      exitCode: code,
      durationSeconds,
      events,
      failures,
      cliAttemptOutcomes,
      ...(taskBoundGraph ? { contextGraphCalls } : {}),
      systemPromptTransport: systemPromptFile ? "file" : "none",
      ...(Object.keys(rtkObservations).length ? { rtkObservations } : {}),
      ...(Object.keys(rtkProviderUsage).length ? { rtkProviderUsage } : {}),
      ...(Object.keys(codexProviderUsage).length ? { codexProviderUsage } : {}),
      ...(Object.keys(codexCommandObservations).length ? { codexCommandObservations } : {}),
      ...(Object.keys(rtkCodexEstimates).length ? { rtkCodexEstimates } : {}),
      ...(rtkCodexCollector && Object.keys(rtkCodexCollector).length ? { rtkCodexCollector } : {}),
      ...(rtkProvenance && Object.keys(rtkProvenance).length ? { rtkProvenance } : {}),
    };
    writeFileSync(traceFile, `${JSON.stringify(tracePayload, null, 2)}\n`, "utf8");
    chmodSync(traceFile, 0o600);

    const delivery = await emitLangfuseTraceSafe(home, bundledRtkRoot, env, tracePayload);
    if (Object.keys(rtkObservations).length || Object.keys(rtkCodexEstimates).length ||
        Object.keys(codexCommandObservations).length) {
      try {
        writeFileSync(join(logdir, `langfuse-delivery-${nowNs}.json`), JSON.stringify(delivery), {
          mode: 0o600, flag: "wx",
        });
      } catch {
        // Telemetry evidence must not change the result.
      }
    }
  }

  if (code !== 0 || !parts.some((pt) => pt.trim().length > 0)) {
    process.stderr.write(`${activeModel} exited ${code || 1}; private diagnostics: ${logdir}\n`);
    return code || 1;
  }

  let finalParts = parts;
  if (
    finalParts.length > 1 &&
    /^(i['\u2019]ll\b|let me\b|i am going to\b|i'm going to\b)/i.test(finalParts[0]!.trim())
  ) {
    finalParts = finalParts.slice(-1);
  }

  const finalReply = finalParts.join("\n");
  writeWorkspaceHandoff(home, workspace, strictOpenCode ? "opencode" : activeModel, env.AI_RUN_ID ?? env.PAPERCLIP_RUN_ID ?? null, finalReply);

  process.stdout.write(`${JSON.stringify({ result: finalReply, session_id: session })}\n`);
  return 0;
}

main()
  .then((code) => { process.exitCode = code; })
  .catch((err) => {
    process.stderr.write(`${err instanceof Error ? err.message : String(err)}\n`);
    process.exitCode = 1;
  });
