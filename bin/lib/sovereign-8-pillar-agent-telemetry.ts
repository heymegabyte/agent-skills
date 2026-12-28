#!/usr/bin/env -S node --experimental-strip-types
/**
 * @file bin/lib/sovereign-8-pillar-agent-telemetry.ts
 * @description Unified Sovereign 8-Pillar Telemetry Engine for Paperclip (swarml.ink),
 * Local builders for analytics, tracing and error reporting.
 * Contract checks run offline. Delivery is handled by separate clients.
 */

import { SENSITIVE_KEY_RE, scrubTelemetryPayload, scrubTelemetryText } from "./telemetry-privacy.ts";
import { createHash, randomBytes } from "node:crypto";
import * as fs from "node:fs";
import { createRequire } from "node:module";
import * as os from "node:os";
import * as path from "node:path";

export const MANDATORY_TELEMETRY_TIMEOUT_MS = 2500;
export const CIRCUIT_BREAKER_STRIKE_THRESHOLD = 3;
export const CIRCUIT_BREAKER_COOLDOWN_MS = 60_000;

export const CANONICAL_28_THEME_TOOLS_LIBRARIES = {
  tier1Core: [
    "@theme.tools/themes",
    "@theme.tools/ui",
    "@theme.tools/blog",
    "@theme.tools/catalog",
    "@theme.tools/testing",
  ],
  tier2CfNativeEngines: [
    "@theme.tools/workflows",
    "@theme.tools/integrations",
    "@theme.tools/social",
    "@theme.tools/scheduling",
    "@theme.tools/signing",
    "@theme.tools/forms",
    "@theme.tools/links",
    "@theme.tools/keys",
    "@theme.tools/notifications",
    "@theme.tools/crm",
    "@theme.tools/inbox",
    "@theme.tools/billing",
    "@theme.tools/status",
    "@theme.tools/kb",
    "@theme.tools/dataplane",
  ],
  tier3FoundationalUtilities: [
    "@theme.tools/telemetry",
    "@theme.tools/auth",
    "@theme.tools/flags",
    "@theme.tools/agent-ui",
    "@theme.tools/seo-geo",
    "@theme.tools/media-video",
    "@theme.tools/crawl-research",
    "@theme.tools/i18n-a11y",
  ],
} as const;

// ── 1. W3C OpenTelemetry traceparent & tracestate ───────────────────────────

export function newTraceId(): string {
  return randomBytes(16).toString("hex");
}

export function newSpanId(): string {
  return randomBytes(8).toString("hex");
}

function traceHex(value: string, size: 16 | 32): string {
  if (value.length === size && /^[0-9a-f]+$/i.test(value) && !/^0+$/.test(value)) return value.toLowerCase();
  return size === 32 ? newTraceId() : newSpanId();
}

export function formatTraceparent(traceId = newTraceId(), spanId = newSpanId(), sampled = true): string {
  const cleanTrace = traceHex(traceId, 32);
  const cleanSpan = traceHex(spanId, 16);
  return `00-${cleanTrace}-${cleanSpan}-${sampled ? "01" : "00"}`;
}

export function formatW3cBaggage(entries: Readonly<Record<string, string | number | boolean | null | undefined>>): string {
  const pairs: string[] = [];
  const keys = new Set<string>();
  let bytes = 0;
  for (const [k, v] of Object.entries(entries)) {
    if (pairs.length >= 64) break;
    if (v == null || !String(v).trim() || /[\r\n]/.test(k + v) || scrubTelemetryText(k) !== k) continue;
    const key = k.trim().replace(/[^A-Za-z0-9._-]/g, "_");
    if (!key || SENSITIVE_KEY_RE.test(key) || keys.has(key)) continue;
    const value = scrubTelemetryText(String(v).trim());
    if (/[\uD800-\uDFFF]/u.test(value)) continue;
    const pair = key + "=" + encodeURIComponent(value);
    const size = pair.length + Number(pairs.length > 0);
    if (bytes + size > 8192) continue;
    bytes += size;
    keys.add(key);
    pairs.push(pair);
  }
  return pairs.join(",");
}

// ── 1b. Core Web Vitals Rating Engine & Durable Outbox Exponential Backoff ──

export type CoreWebVitalMetricName = "LCP" | "CLS" | "INP" | "FCP" | "TTFB";
export type CoreWebVitalRating = "good" | "needs-improvement" | "poor";

const CWV_THRESHOLDS: Record<CoreWebVitalMetricName, readonly [number, number]> = {
  LCP: [2500, 4000],
  CLS: [0.1, 0.25],
  INP: [200, 500],
  FCP: [1800, 3000],
  TTFB: [800, 1800],
};

export function rateCoreWebVitals(
  metrics: Partial<Record<CoreWebVitalMetricName, number>>,
): Record<string, { readonly value: number; readonly rating: CoreWebVitalRating }> {
  const result: Record<string, { readonly value: number; readonly rating: CoreWebVitalRating }> = {};
  for (const [key, rawVal] of Object.entries(metrics)) {
    const name = key.toUpperCase() as CoreWebVitalMetricName;
    if (!(name in CWV_THRESHOLDS) || typeof rawVal !== "number" || !Number.isFinite(rawVal) || rawVal < 0) {
      continue;
    }
    const [good, poor] = CWV_THRESHOLDS[name];
    const rating: CoreWebVitalRating = rawVal <= good ? "good" : rawVal <= poor ? "needs-improvement" : "poor";
    result[name] = { value: rawVal, rating };
  }
  return result;
}

export function computeTelemetryRetryBackoff(input: {
  readonly attempts: number;
  readonly timedOut?: boolean;
  readonly deduplicatesAmbiguousDelivery?: boolean;
}): {
  readonly status: "retry" | "dead_letter" | "reconcile_required";
  readonly delayMs: number | null;
} {
  if (!Number.isSafeInteger(input.attempts) || input.attempts < 0) throw new RangeError("Invalid retry count");
  if (input.timedOut && input.deduplicatesAmbiguousDelivery !== true) {
    return { status: "reconcile_required", delayMs: null };
  }
  if (input.attempts >= 4) {
    return { status: "dead_letter", delayMs: null };
  }
  const delayMs = 1_000 * 2 ** input.attempts;
  return { status: "retry", delayMs };
}

// ── 2. Recursive Secret, Token & PII Scrubber ───────────────────────────────

export { scrubTelemetryPayload, scrubTelemetryText } from "./telemetry-privacy.ts";

// ── 3. GTM Consent Mode v2 & GA4 Measurement Protocol Builders ──────────────

export interface ConsentModeV2State {
  readonly ad_storage: "granted" | "denied";
  readonly analytics_storage: "granted" | "denied";
  readonly ad_user_data: "granted" | "denied";
  readonly ad_personalization: "granted" | "denied";
  readonly security_storage: "granted";
  readonly wait_for_update: 500;
}

export function buildGtmConsentModeV2State(opts?: {
  readonly analytics?: boolean;
  readonly marketing?: boolean;
}): ConsentModeV2State {
  const analytics = opts?.analytics === true;
  const marketing = opts?.marketing === true;
  return {
    ad_storage: marketing ? "granted" : "denied",
    analytics_storage: analytics ? "granted" : "denied",
    ad_user_data: marketing ? "granted" : "denied",
    ad_personalization: marketing ? "granted" : "denied",
    security_storage: "granted",
    wait_for_update: 500,
  };
}

export function encodeGoogleConsentGcsGcd(state: ConsentModeV2State): {
  readonly gcs: "G100" | "G101" | "G110" | "G111";
  readonly gcd: string;
} {
  const adBit = state.ad_storage === "granted" ? "1" : "0";
  const analyticsBit = state.analytics_storage === "granted" ? "1" : "0";
  const gcs = `G1${adBit}${analyticsBit}` as "G100" | "G101" | "G110" | "G111";
  const seg = (val: "granted" | "denied") => (val === "granted" ? "t3" : "p3");
  const gcd = `13${seg(state.ad_storage)}${seg(state.analytics_storage)}${seg(state.ad_user_data)}${seg(state.ad_personalization)}l5`;
  return { gcs, gcd };
}

// Only recognize a single complete legacy cookie. Prefer a consented gtag get result.
export function extractGa4ClientIdFromCookie(cookieHeader: string): string | null {
  const candidates = cookieHeader.split(";").map(part => part.trim()).filter(part => part.startsWith("_ga="));
  if (candidates.length !== 1) return null;
  return /^_ga=GA1\.\d+\.(\d+\.\d+)$/.exec(candidates[0])?.[1] ?? null;
}

function validAnalyticsId(value: string): boolean {
  return !!value.trim() && !/[\r\n]/.test(value) && scrubTelemetryText(value) === value;
}

export function buildGa4ServerPurchaseEvent(input: {
  readonly clientId: string;
  readonly transactionId: string;
  readonly value: number;
  readonly currency?: string;
  readonly traceId: string;
  readonly items?: ReadonlyArray<{ readonly item_id: string; readonly item_name: string; readonly price: number }>;
}): Record<string, unknown> {
  if (!validAnalyticsId(input.clientId) || !validAnalyticsId(input.transactionId) ||
      !/^(?!0{32})[0-9a-f]{32}$/.test(input.traceId)) throw new TypeError("Invalid purchase identity");
  const currency = input.currency ?? "USD";
  if (!/^[A-Z]{3}$/.test(currency) || !Number.isFinite(input.value) || input.value < 0)
    throw new RangeError("Invalid purchase amount or currency");
  if ((input.items?.length ?? 0) > 200) throw new RangeError("Too many purchase items");
  const items = (input.items ?? []).map(({ item_id, item_name, price }) => {
    if (!validAnalyticsId(item_id) || !item_name.trim() || !Number.isFinite(price) || price < 0)
      throw new TypeError("Invalid purchase item");
    return { item_id, item_name: scrubTelemetryText(item_name), price };
  });
  return {
    client_id: input.clientId,
    consent: { ad_user_data: "DENIED", ad_personalization: "DENIED" },
    events: [
      {
        name: "purchase",
        params: {
          transaction_id: input.transactionId,
          value: input.value,
          currency,
          trace_id: input.traceId,
          items,
        },
      },
    ],
  };
}

// Internal scheduling preference only. Provider pricing depends on model and calendar.
export function evaluateDeepSeekOffPeakWindow(referenceMs: number = Date.now()) {
  const d = new Date(referenceMs);
  const utcMinutes = d.getUTCHours() * 60 + d.getUTCMinutes();
  const utcSeconds = utcMinutes * 60 + d.getUTCSeconds();
  // 16:30 UTC = 990 min (59400s); 00:30 UTC = 30 min (1800s)
  const isOffPeakUtc = utcMinutes >= 990 || utcMinutes < 30;
  let secondsUntilTransition = 0;
  if (isOffPeakUtc) {
    secondsUntilTransition =
      utcMinutes >= 990 ? 86_400 - utcSeconds + 1_800 : 1_800 - utcSeconds;
  } else {
    secondsUntilTransition = 59_400 - utcSeconds;
  }
  return {
    timestampIso: d.toISOString(),
    isOffPeakUtc,
    windowScheduleLabel: "16:30–00:30 UTC",
    scope: "internal-schedule" as const,
    secondsUntilTransition: Math.max(0, secondsUntilTransition),
  };
}

export function buildPublicObservabilityEnv(
  envRecord: Readonly<Record<string, unknown>> = {},
): Record<string, string | boolean> {
  const allowKeys = ["SENTRY_DSN", "SENTRY_RELEASE", "POSTHOG_PROJECT_API_KEY", "POSTHOG_HOST", "OTLP_ENABLED"];
  const out: Record<string, string | boolean> = {};
  for (const key of allowKeys) {
    const val = envRecord[key] ?? envRecord[`VITE_${key}`];
    if (key === "OTLP_ENABLED") {
      if (typeof val === "boolean" || val === "true" || val === "false") out[key] = val;
      continue;
    }
    if (typeof val !== "string" || !val.trim() || /[\r\n]/.test(val)) continue;
    const value = val.trim();
    if (/(?:phx_|sk[-_](?:live|test|ant|proj|lf)[-_]|rk_(?:live|test)_|whsec_|ghp_|github_pat_)/i.test(value)) continue;
    if (key === "POSTHOG_PROJECT_API_KEY") {
      if (/^phc_[a-zA-Z0-9_-]+$/.test(value)) out[key] = value;
    } else if (key === "SENTRY_RELEASE") {
      if (scrubTelemetryText(value) === value)
        out[key] = value;
    } else {
      const url = URL.parse(value);
      if (!url || url.password || /[?#]/.test(value) || scrubTelemetryText(url.pathname) !== url.pathname) continue;
      const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
      if (url.protocol !== "https:" && !(local && url.protocol === "http:")) continue;
      if (key === "SENTRY_DSN") {
        if (!/^[a-zA-Z0-9_-]+$/.test(url.username) || !/\/\d+\/?$/.test(url.pathname)) continue;
      } else if (url.username) continue;
      out[key] = value;
    }
  }
  return out;
}

export interface CircuitBreakerAccountEntry {
  readonly trippedAtMs: number;
  readonly cooldownUntilMs: number;
  readonly reason: string;
  readonly consecutiveFailures: number;
}

export function pruneExpiredCircuitBreakerAccounts(
  accounts: Readonly<Record<string, CircuitBreakerAccountEntry>>,
  nowMs: number = Date.now(),
): {
  readonly activeAccounts: Record<string, CircuitBreakerAccountEntry>;
  readonly prunedAccountKeys: string[];
} {
  const activeAccounts: Record<string, CircuitBreakerAccountEntry> = {};
  const prunedAccountKeys: string[] = [];
  for (const [key, entry] of Object.entries(accounts)) {
    if (entry && typeof entry.cooldownUntilMs === "number" && entry.cooldownUntilMs > nowMs) {
      activeAccounts[key] = entry;
    } else {
      prunedAccountKeys.push(key);
    }
  }
  return { activeAccounts, prunedAccountKeys };
}

function maintainSpools<T>(logsDir: string, limit: number, work: () => T): T {
  if (!Number.isSafeInteger(limit) || limit < 1) throw new RangeError("Expected a positive retention limit");
  fs.mkdirSync(logsDir, { recursive: true, mode: 0o700 });
  // Load SQLite only when doing filesystem maintenance.
  const journal: { withTelemetryLock: (directory: string, callback: () => T) => T } =
    createRequire(import.meta.url)("../../control-plane/rtk-telemetry-journal.mjs");
  return journal.withTelemetryLock(logsDir, work);
}

function readSpool(file: string): Buffer {
  const info = fs.lstatSync(file, { throwIfNoEntry: false });
  if (!info) return Buffer.alloc(0);
  if (!info.isFile() || info.nlink !== 1) throw new Error("Expected a regular spool file with a single link");
  return fs.readFileSync(file);
}

function spoolLines(bytes: Buffer): string[] {
  return bytes.toString("utf8").split(/\r?\n/).filter(line => line.trim().length > 0);
}

function publishSpool(file: string, bytes: Buffer, snapshot: Buffer): void {
  const stagingDir = fs.mkdtempSync(path.join(path.dirname(file), ".telemetry-archive-"));
  try {
    const staged = path.join(stagingDir, "archive.jsonl");
    fs.writeFileSync(staged, bytes, { mode: 0o600, flush: true });
    // Cooperative writers wait for the reservation. Also retain any complete
    // suffix already written by a legacy client before this final check.
    const current = readSpool(file);
    if (!current.subarray(0, snapshot.length).equals(snapshot)) {
      throw new Error("Telemetry snapshot changed during publication");
    }
    if (current.length > snapshot.length) {
      fs.appendFileSync(staged, current.subarray(snapshot.length), { flush: true });
    }
    fs.renameSync(staged, file);
  } finally {
    fs.rmSync(stagingDir, { recursive: true, force: true });
  }
}

export function flushAndArchiveTelemetrySpools(logsDir: string, maxArchiveLines = 500) {
  return maintainSpools(logsDir, maxArchiveLines, () => {
    const archivePath = path.join(logsDir, "telemetry-spool-archive.jsonl");
    const result = { flushedLangfuseLines: 0, flushedEightPillarLines: 0, archivePath };
    if (fs.existsSync(path.join(logsDir, "rtk-telemetry.sqlite"))) return result;

    const active = ["langfuse-spool.jsonl", "telemetry-8pillar-spool.jsonl"].map(name => {
      const file = path.join(logsDir, name);
      const snapshot = readSpool(file);
      return { file, snapshot, lines: spoolLines(snapshot) };
    });
    const pending = active.flatMap(source => source.lines);
    if (!pending.length) return result;
    const archive = readSpool(archivePath);
    const retained = spoolLines(archive).concat(pending).slice(-maxArchiveLines);
    publishSpool(archivePath, Buffer.from(retained.join("\n") + "\n"), archive);
    // A crash between publication and cleanup can duplicate a receipt.
    for (const source of active) {
      if (source.lines.length) publishSpool(source.file, Buffer.alloc(0), source.snapshot);
    }
    result.flushedLangfuseLines = active[0].lines.length;
    result.flushedEightPillarLines = active[1].lines.length;
    return result;
  });
}

export function evaluateVoiceKitCreditRunway(input: {
  readonly totalGrantUsd?: number;
  readonly consumedUsd?: number;
  readonly avgCostPerHourUsd?: number;
} = {}): {
  readonly provider: "voicekit";
  readonly replacesDeprecatedProvider: "elevenlabs";
  readonly elevenlabsEnabled: false;
  readonly totalGrantUsd: number;
  readonly consumedUsd: number | null;
  readonly remainingUsd: number | null;
  readonly utilizationPct: number | null;
  readonly estimatedRemainingVoiceHours: number | null;
  readonly balanceVerified: false;
  readonly alertStatus: "unknown" | "healthy" | "warning_80pct" | "critical_95pct";
  readonly providerChain: readonly ["voicekit", "piper-local"];
} {
  if (input.totalGrantUsd !== undefined && (!Number.isFinite(input.totalGrantUsd) || input.totalGrantUsd <= 0))
    throw new RangeError("Expected a positive grant");
  if (input.consumedUsd !== undefined && (!Number.isFinite(input.consumedUsd) || input.consumedUsd < 0))
    throw new RangeError("Expected nonnegative usage");
  const rate = input.avgCostPerHourUsd;
  if (rate !== undefined && (!Number.isFinite(rate) || rate <= 0))
    throw new RangeError("Expected a positive hourly rate");
  const totalGrantUsd = input.totalGrantUsd ?? 17_000;
  const consumedUsd = input.consumedUsd ?? null;
  const remainingUsd = consumedUsd === null ? null : Math.max(0, totalGrantUsd - consumedUsd);
  const ratio = consumedUsd === null ? null : consumedUsd / totalGrantUsd;
  const utilizationPct = ratio === null ? null : Number((ratio * 100).toFixed(2));
  const estimatedRemainingVoiceHours = remainingUsd === null || rate === undefined
    ? null : Number((remainingUsd / rate).toFixed(1));
  if ([estimatedRemainingVoiceHours, utilizationPct].some(value => value !== null && !Number.isFinite(value)))
    throw new RangeError("Estimate exceeds numeric range");
  const alertStatus = ratio === null ? "unknown"
    : ratio >= 0.95 ? "critical_95pct" : ratio >= 0.8 ? "warning_80pct" : "healthy";
  return {
    provider: "voicekit",
    replacesDeprecatedProvider: "elevenlabs",
    elevenlabsEnabled: false,
    balanceVerified: false,
    totalGrantUsd,
    consumedUsd,
    remainingUsd,
    utilizationPct,
    estimatedRemainingVoiceHours,
    alertStatus,
    providerChain: ["voicekit", "piper-local"],
  };
}

export function buildCloudflareFreeTierSecurityManifest(): {
  readonly scope: "configuration-plan";
  readonly liveVerified: false;
  readonly wafCustomRulesCount: 5;
  readonly rateLimitRulesCount: 1;
  readonly securityHeadersCount: 4;
  readonly cacheRulesCount: 2;
  readonly compressionRulesCount: 1;
  readonly compressionAlgorithms: readonly ["zstd", "brotli", "gzip"];
  readonly configRulesCount: 1;
  readonly smartTieredCache: "on";
  readonly botFightMode: true;
  readonly aiBotsProtection: "block";
  readonly leakedCredentialChecks: true;
  readonly pageShield: true;
  readonly dnssec: "active";
  readonly speedBrain: "on";
  readonly hstsPreload: true;
  readonly postQuantumKeyExchange: "on";
  readonly encryptedClientHello: "on";
  readonly urlNormalizationScope: "both";
  readonly urlNormalizationType: "cloudflare";
  readonly zoneSettingsCount: 25;
  readonly aiGatewaysHardened: 4;
  readonly wafRuleIds: readonly string[];
  readonly securityHeaders: readonly string[];
} {
  return {
    scope: "configuration-plan",
    liveVerified: false,
    wafCustomRulesCount: 5,
    rateLimitRulesCount: 1,
    securityHeadersCount: 4,
    cacheRulesCount: 2,
    compressionRulesCount: 1,
    compressionAlgorithms: ["zstd", "brotli", "gzip"],
    configRulesCount: 1,
    smartTieredCache: "on",
    botFightMode: true,
    aiBotsProtection: "block",
    leakedCredentialChecks: true,
    pageShield: true,
    dnssec: "active",
    speedBrain: "on",
    hstsPreload: true,
    postQuantumKeyExchange: "on",
    encryptedClientHello: "on",
    urlNormalizationScope: "both",
    urlNormalizationType: "cloudflare",
    zoneSettingsCount: 25,
    aiGatewaysHardened: 4,
    wafRuleIds: [
      "[Free-WAF-1] Block Sensitive Dotfiles, VCS, Env & Backup Leaks",
      "[Free-WAF-2] Block CMS, PHP, CGI & Path Traversal Exploit Probes",
      "[Free-WAF-3] Block Known Vulnerability Scanner & Exploit User-Agents",
      "[Free-WAF-4] Enforce Standard HTTP Methods & Block TRACE/TRACK Abuse",
      "[Free-WAF-5] Managed Challenge on Empty-UA Automated Auth & Admin Probes",
    ],
    securityHeaders: [
      "X-Content-Type-Options: nosniff",
      "Referrer-Policy: strict-origin-when-cross-origin",
      "X-Permitted-Cross-Domain-Policies: none",
      "Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()",
    ],
  };
}

export function buildPostHogFeatureFlagAndSurveyEvents(input: {
  readonly distinctId: string;
  readonly traceId: string;
  readonly flagKey: string;
  readonly flagValue: string | boolean;
  readonly surveyId?: string;
  readonly surveyResponse?: string;
}): ReadonlyArray<Record<string, unknown>> {
  const events: Array<Record<string, unknown>> = [
    {
      event: "$feature_flag_called",
      distinct_id: input.distinctId,
      properties: {
        $feature_flag: input.flagKey,
        $feature_flag_response: input.flagValue,
        trace_id: input.traceId,
        $lib: "sovereign-8-pillar-agent-telemetry",
      },
    },
  ];
  if (input.surveyId) {
    events.push({
      event: "survey sent",
      distinct_id: input.distinctId,
      properties: {
        $survey_id: input.surveyId,
        $survey_response: scrubTelemetryText(input.surveyResponse ?? ""),
        trace_id: input.traceId,
      },
    });
  }
  return events;
}

export function buildSentryReleaseSessionAndCronEnvelope(input: {
  readonly release: string;
  readonly environment?: string;
  readonly monitorSlug: string;
  readonly status: "in_progress" | "ok" | "error";
  readonly durationSeconds?: number;
}): {
  readonly sessionItem: Record<string, unknown>;
  readonly checkInItem: Record<string, unknown>;
} {
  const duration = input.durationSeconds;
  if (duration !== undefined && (!Number.isFinite(duration) || duration < 0))
    throw new RangeError("Invalid cron duration");
  return {
    sessionItem: {
      type: "session",
      attrs: {
        release: input.release,
        environment: input.environment ?? "production",
      },
      status: input.status === "error" ? "crashed" : "ok",
      init: true,
      started: new Date().toISOString(),
    },
    checkInItem: {
      type: "check_in",
      monitor_slug: input.monitorSlug,
      status: input.status,
      release: input.release,
      environment: input.environment ?? "production",
      ...(input.status !== "in_progress" && duration !== undefined ? { duration } : {}),
    },
  };
}

export function buildLangfuseScoreEvent(input: {
  readonly traceId: string;
  readonly observationId?: string;
  readonly name: string;
  readonly value: number | string;
  readonly dataType?: "NUMERIC" | "CATEGORICAL" | "BOOLEAN";
  readonly comment?: string;
}): Record<string, unknown> {
  const { value } = input;
  const dataType = input.dataType ?? (typeof value === "number" ? "NUMERIC" : "CATEGORICAL");
  const valid = dataType === "NUMERIC" ? Number.isFinite(value)
    : dataType === "BOOLEAN" ? value === 0 || value === 1
    : dataType === "CATEGORICAL" && typeof value === "string" && value.trim().length > 0;
  if (!valid || !input.name.trim() || !input.traceId.trim() || input.observationId?.trim() === "")
    throw new TypeError("Invalid score identity, data type or value");
  const identity = JSON.stringify([input.traceId, input.observationId ?? null, input.name]);
  return {
    id: "score_" + createHash("sha256").update(identity).digest("hex"),
    traceId: input.traceId,
    observationId: input.observationId ?? null,
    name: scrubTelemetryText(input.name),
    value: typeof value === "string" ? scrubTelemetryText(value) : value,
    dataType,
    comment: input.comment ? scrubTelemetryText(input.comment) : null,
    timestamp: new Date().toISOString(),
  };
}

export function buildGtmServerSideTaggingHeaders(input: {
  readonly containerConfigId: string;
  readonly previewHeader?: string;
  readonly traceparent: string;
}): Record<string, string> {
  if (!/^GTM-[A-Z0-9]+$/.test(input.containerConfigId)) throw new TypeError("Invalid container ID");
  if (!/^00-(?!0{32})[0-9a-f]{32}-(?!0{16})[0-9a-f]{16}-[0-9a-f]{2}$/.test(input.traceparent))
    throw new TypeError("Expected W3C version 00 trace context");
  const headers: Record<string, string> = { "x-gtm-container-id": input.containerConfigId, traceparent: input.traceparent };
  if (input.previewHeader !== undefined) {
    if (!/^[!-~]+$/.test(input.previewHeader)) throw new TypeError("Expected a nonempty preview header");
    headers["x-gtm-server-preview"] = input.previewHeader;
  }
  return headers;
}

interface Observation { readonly id: string }

function observations<T extends Observation>(rows?: readonly T[]) {
  const ids = new Set<string>();
  for (const row of rows ?? []) {
    const id = row.id.trim();
    if (!id || ids.has(id)) throw new TypeError("Expected unique observation IDs");
    ids.add(id);
  }
  return {
    total: rows?.length ?? null,
    count(key: keyof T) {
      if (!rows || rows.some(row => typeof row[key] !== "boolean")) return null;
      return rows.filter(row => row[key] === true).length;
    },
  };
}

interface Workspace extends Observation {
  toolsMd?: boolean;
  heartbeatMd?: boolean;
  fourHarnessSoulMd?: boolean;
}

export function evaluatePaperclipGovernanceAndWorkspaceParity(input: {
  activeAgents?: readonly (Observation & { granted?: boolean })[];
  workspaces?: readonly Workspace[];
} = {}) {
  const agents = observations(input.activeAgents);
  const granted = agents.count("granted");
  const workspaces = observations(input.workspaces);
  return {
    activeAgentsCount: agents.total,
    agentsWithPermissionGrants: granted,
    agentsWithoutPermissions: agents.total === null || granted === null ? null : agents.total - granted,
    openclawWorkspacesCount: workspaces.total,
    workspacesWithToolsMd: workspaces.count("toolsMd"),
    workspacesWithHeartbeatMd: workspaces.count("heartbeatMd"),
    workspacesWithFourHarnessSoulMd: workspaces.count("fourHarnessSoulMd"),
  };
}

interface RepositoryObservation extends Observation {
  agentsMd?: boolean;
  claudeMd?: boolean;
  openSpecProjectMd?: boolean;
  securityTxt?: boolean;
  llmsTxt?: boolean;
  robotsTxt?: boolean;
  themeToolsV2?: boolean;
  thinShell?: boolean;
  themeProposal?: boolean;
  web?: boolean;
  speculationRules?: boolean;
  darkTheme?: boolean;
  consentDefaultDeny?: boolean;
}

export function evaluateFleet55RepositoryMultiAxisConvergence(rows?: readonly RepositoryObservation[]) {
  const repos = observations(rows);
  const web = observations(rows?.every(row => typeof row.web === "boolean") ? rows.filter(row => row.web) : undefined);
  return {
    totalRemoteRepositories: repos.total,
    reposWithAgentsMd: repos.count("agentsMd"),
    reposWithClaudeMd: repos.count("claudeMd"),
    reposWithOpenSpecProjectMd: repos.count("openSpecProjectMd"),
    reposWithRfc9116SecurityTxt: repos.count("securityTxt"),
    reposWithGeoLlmsTxt: repos.count("llmsTxt"),
    reposWithAiRobotsTxt: repos.count("robotsTxt"),
    reposWithThemeToolsJsonV2: repos.count("themeToolsV2"),
    reposWithThinShellRuntimeAdapter: repos.count("thinShell"),
    reposWithOpenSpecThemeToolsProposal: repos.count("themeProposal"),
    webReposWithSpeculationRules: web.count("speculationRules"),
    webReposWithDarkThemeColorMeta: web.count("darkTheme"),
    webReposWithGtmConsentModeV2DefaultDeny: web.count("consentDefaultDeny"),
  };
}

export function buildGtmDataLayerEvent(input: {
  readonly containerId?: string;
  readonly eventName: string;
  readonly traceId: string;
  readonly traceparent: string;
  readonly attributes?: Record<string, unknown>;
  readonly consent?: { analytics?: boolean; marketing?: boolean };
}): Record<string, unknown> {
  const safeEventName = input.eventName === "page_view" ? "tt_governed_navigation" : input.eventName;
  return {
    ...(scrubTelemetryPayload(input.attributes ?? {}) as Record<string, unknown>),
    event: scrubTelemetryText(safeEventName),
    gtm_container_id: input.containerId ?? "GTM-THEMETOOLS",
    trace_id: input.traceId,
    traceparent: input.traceparent,
    consent_mode_v2: buildGtmConsentModeV2State(input.consent),
    timestamp_iso: new Date().toISOString(),
  };
}

export function buildGa4MeasurementProtocolPayload(input: {
  readonly clientId: string;
  readonly eventName: string;
  readonly sessionId: string;
  readonly traceId: string;
  readonly params?: Record<string, unknown>;
}): Record<string, unknown> {
  const validName = (name: string) => /^[A-Za-z][A-Za-z0-9_]{0,39}$/.test(name);
  const session = Number(input.sessionId);
  if (!validAnalyticsId(input.clientId) || !validName(input.eventName) ||
      !/^[1-9][0-9]*$/.test(input.sessionId) || !Number.isSafeInteger(session) ||
      !/^[0-9a-f]{32}$/.test(input.traceId) || /^0+$/.test(input.traceId)) {
    throw new TypeError("Invalid GA4 event identity");
  }
  const fields = Object.entries(input.params ?? {});
  if (fields.length > 23) throw new RangeError("GA4 allows 25 parameters including session and trace");
  for (const [key, value] of fields) {
    if (!validName(key) || key === "session_id" || key === "trace_id" ||
        (typeof value === "string" ? Array.from(value).length > 100 : !Number.isFinite(value))) {
      throw new TypeError("Invalid GA4 parameter");
    }
  }
  const params = scrubTelemetryPayload(input.params ?? {}) as Record<string, unknown>;
  return {
    client_id: input.clientId,
    consent: { ad_personalization: "DENIED" },
    events: [{
      name: input.eventName,
      params: { ...params, session_id: session, trace_id: input.traceId },
    }],
  };
}

// ── 4. PostHog AI tree with optional feedback ($ai_trace, $ai_span, $ai_generation, $ai_feedback) ──

export function buildPostHogAiGenerationPayload(input: {
  readonly apiKey: string;
  readonly distinctId: string;
  readonly traceId: string;
  readonly spanId?: string;
  readonly parentId?: string;
  readonly traceparent: string;
  readonly model: string;
  readonly provider: string;
  readonly latencySeconds: number;
  readonly inputCharacters: number;
  readonly outputCharacters?: number;
  readonly inputTokens?: number;
  readonly outputTokens?: number;
  readonly feedback?: { score: 0 | 1; text?: string };
  readonly exitCode: number;
  readonly escalationTier: string;
  readonly taskTier: string;
  readonly runId?: string | null;
}): Record<string, unknown> {
  if (!Number.isFinite(input.latencySeconds) || input.latencySeconds < 0 || !Number.isSafeInteger(input.exitCode))
    throw new RangeError("Invalid latency or exit code");
  const spanId = input.spanId ?? newSpanId();
  for (const count of [input.inputTokens, input.outputTokens, input.inputCharacters, input.outputCharacters]) {
    if (count !== undefined && (!Number.isSafeInteger(count) || count < 0)) throw new RangeError("Invalid usage");
  }
  if (spanId === input.parentId || spanId === input.traceId) throw new TypeError("Invalid span parent");
  return {
    api_key: input.apiKey,
    batch: scrubTelemetryPayload([
      {
        event: "$ai_trace",
        distinct_id: input.distinctId,
        timestamp: new Date().toISOString(),
        properties: {
          $ai_trace_id: input.traceId,
          $ai_latency: input.latencySeconds,
          $ai_is_error: input.exitCode !== 0,
          $ai_trace_metadata: {
            escalation_tier: input.escalationTier,
            task_tier: input.taskTier,
            paperclip_run_id: input.runId ?? null,
          },
          traceparent: input.traceparent,
        },
      },
      {
        event: "$ai_span",
        distinct_id: input.distinctId,
        timestamp: new Date().toISOString(),
        properties: {
          $ai_trace_id: input.traceId,
          $ai_span_id: spanId,
          $ai_parent_id: input.parentId ?? input.traceId,
          $ai_span_name: `cr:${input.provider}:${input.model}`,
          $ai_latency: input.latencySeconds,
          $ai_is_error: input.exitCode !== 0,
          traceparent: input.traceparent,
        },
      },
      {
        event: "$ai_generation",
        distinct_id: input.distinctId,
        timestamp: new Date().toISOString(),
        properties: {
          $ai_trace_id: input.traceId,
          $ai_span_id: newSpanId(),
          $ai_parent_id: spanId,
          $ai_model: input.model,
          $ai_provider: input.provider,
          $ai_latency: input.latencySeconds,
          ...(input.inputTokens === undefined ? { estimated_input_tokens: Math.ceil(input.inputCharacters / 4) } : { $ai_input_tokens: input.inputTokens }),
          ...(input.outputTokens !== undefined ? { $ai_output_tokens: input.outputTokens }
            : input.outputCharacters === undefined ? {} : { estimated_output_tokens: Math.ceil(input.outputCharacters / 4) }),
          cli_exit_code: input.exitCode,
          $ai_is_error: input.exitCode !== 0,
          traceparent: input.traceparent,
          paperclip_run_id: input.runId ?? null,
          escalation_tier: input.escalationTier,
          task_tier: input.taskTier,
          $lib: "@theme.tools/telemetry-openclaw-bridge",
        },
      },
      ...(input.feedback ? [{
        event: "$ai_feedback",
        distinct_id: input.distinctId,
        timestamp: new Date().toISOString(),
        properties: {
          $ai_trace_id: input.traceId,
          $ai_score: input.feedback.score,
          $ai_feedback_text: input.feedback.text,
          traceparent: input.traceparent,
        },
      }] : []),
    ]),
  };
}
// ── 4b. Langfuse Cloud v4 OTLP/HTTP JSON Exporter & Tail-Based Sampler ──────

export const LANGFUSE_V4_OTLP_TRACES_PATH = "/api/public/otel/v1/traces";
export const LANGFUSE_INGESTION_VERSION_HEADER = "x-langfuse-ingestion-version";
export const LANGFUSE_INGESTION_VERSION_VALUE = "4";
export const LANGFUSE_LEGACY_SUNSET_ISO = "2026-11-16T00:00:00.000Z";

export function auditLangfuseV4Endpoint(endpointUrl: string): {
  readonly endpointUrl: string;
  readonly normalizedV4EndpointUrl: string;
  readonly usesLegacyPath: boolean;
  readonly isPastLegacySunset: boolean;
  readonly requiredHeaders: Record<string, string>;
} {
  const u = URL.parse(endpointUrl);
  if (!u || u.username || u.password || u.href.includes("?") || u.href.includes("#") ||
      (u.protocol !== "https:" && !(u.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(u.hostname)))) {
    throw new TypeError("Invalid Langfuse endpoint");
  }
  const pathname = u.pathname.replace(/\/+$/, "");
  const legacy = /\/api\/public\/(?:ingestion|traces|generations)$/;
  const prefix = pathname.replace(legacy, "").replace(/\/api\/public\/otel(?:\/v1\/traces)?$/, "");
  const cloud = ["cloud.langfuse.com", "us.cloud.langfuse.com", "jp.cloud.langfuse.com"].includes(u.hostname);
  return {
    endpointUrl: u.href,
    normalizedV4EndpointUrl: u.origin + prefix + LANGFUSE_V4_OTLP_TRACES_PATH,
    usesLegacyPath: legacy.test(pathname),
    isPastLegacySunset: cloud && Date.now() >= Date.parse(LANGFUSE_LEGACY_SUNSET_ISO),
    requiredHeaders: {
      [LANGFUSE_INGESTION_VERSION_HEADER]: LANGFUSE_INGESTION_VERSION_VALUE,
      "Content-Type": "application/json",
    },
  };
}

export function buildLangfuseV4OtlpPayload(input: {
  readonly traceId: string;
  readonly spanId: string;
  readonly name: string;
  readonly operationName?: string;
  readonly providerName: string;
  readonly requestModel: string;
  readonly inputTokens: number;
  readonly outputTokens: number;
  readonly startTimeMs: number;
  readonly endTimeMs: number;
  readonly agentId?: string;
  readonly agentName?: string;
  readonly conversationId?: string;
  readonly toolName?: string;
  readonly hasError?: boolean;
  readonly errorMessage?: string;
  readonly attributes?: Record<string, string | number | boolean>;
}): Record<string, unknown> {
  const cleanTrace = traceHex(input.traceId, 32);
  const cleanSpan = traceHex(input.spanId, 16);
  for (const n of [input.inputTokens, input.outputTokens, input.startTimeMs, input.endTimeMs]) {
    if (!Number.isSafeInteger(n) || n < 0) throw new RangeError("Invalid token count or timestamp");
  }
  if (input.startTimeMs > input.endTimeMs || input.endTimeMs > 18_446_744_073_709)
    throw new RangeError("Invalid span interval");
  const startNano = String(BigInt(input.startTimeMs) * 1_000_000n);
  const endNano = String(BigInt(input.endTimeMs) * 1_000_000n);
  const attrs: Array<{ key: string; value: Record<string, unknown> }> = [
    { key: "langfuse.observation.type", value: { stringValue: "generation" } },
    { key: "gen_ai.operation.name", value: { stringValue: scrubTelemetryText(input.operationName ?? "invoke_agent") } },
    { key: "gen_ai.provider.name", value: { stringValue: scrubTelemetryText(input.providerName) } },
    { key: "gen_ai.request.model", value: { stringValue: scrubTelemetryText(input.requestModel) } },
    { key: "gen_ai.usage.input_tokens", value: { intValue: String(input.inputTokens) } },
    { key: "gen_ai.usage.output_tokens", value: { intValue: String(input.outputTokens) } },
  ];
  if (input.agentId) {
    attrs.push({ key: "gen_ai.agent.id", value: { stringValue: scrubTelemetryText(input.agentId) } });
  }
  if (input.agentName) {
    attrs.push({ key: "gen_ai.agent.name", value: { stringValue: scrubTelemetryText(input.agentName) } });
  }
  if (input.conversationId) {
    attrs.push({ key: "gen_ai.conversation.id", value: { stringValue: scrubTelemetryText(input.conversationId) } });
  }
  if (input.toolName) {
    attrs.push({ key: "gen_ai.tool.name", value: { stringValue: scrubTelemetryText(input.toolName) } });
  }

  const reserved = new Set(attrs.map(attr => attr.key));
  for (const [k, v] of Object.entries(input.attributes ?? {})) {
    if (reserved.has(k) || !k.trim() || scrubTelemetryText(k) !== k) continue;
    if (typeof v === "number" && Number.isInteger(v) && !Number.isSafeInteger(v)) continue;
    const cleanVal = SENSITIVE_KEY_RE.test(k)
      ? "[REDACTED]"
      : typeof v === "string"
        ? scrubTelemetryText(v)
        : v;
    if (typeof cleanVal === "string") {
      attrs.push({ key: k, value: { stringValue: cleanVal } });
    } else if (typeof cleanVal === "boolean") {
      attrs.push({ key: k, value: { boolValue: cleanVal } });
    } else if (typeof cleanVal === "number" && Number.isFinite(cleanVal)) {
      if (Number.isInteger(cleanVal)) {
        attrs.push({ key: k, value: { intValue: String(cleanVal) } });
      } else {
        attrs.push({ key: k, value: { doubleValue: cleanVal } });
      }
    }
  }

  return {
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
            scope: {
              name: "@theme.tools/telemetry/langfuse-v4-otlp",
              version: "4.0.0",
            },
            spans: [
              {
                traceId: cleanTrace,
                spanId: cleanSpan,
                name: scrubTelemetryText(input.name),
                kind: 3,
                startTimeUnixNano: startNano,
                endTimeUnixNano: endNano,
                attributes: attrs,
                status: input.hasError
                  ? { code: 2, message: scrubTelemetryText(input.errorMessage ?? "turn_error") }
                  : { code: 1 },
              },
            ],
          },
        ],
      },
    ],
  };
}

export function evaluateTailBasedSampling(input: {
  readonly traceId: string;
  readonly hasError: boolean;
  readonly durationMs: number;
  readonly baseSampleRate?: number;
}): { readonly sampled: boolean; readonly reason: string } {
  if (input.hasError) return { sampled: true, reason: "error_override" };
  if (input.durationMs >= 30_000) return { sampled: true, reason: "latency_tail_override" };
  const bucket = parseInt(fnv1aHex(input.traceId), 16) / 0x1_0000_0000;
  const rate = Math.min(1, Math.max(0, input.baseSampleRate ?? 1.0));
  return {
    sampled: bucket < rate,
    reason: bucket < rate ? "probabilistic_keep" : "probabilistic_drop",
  };
}

// ── 4c. @theme.tools/ai-gateway Prompt Cache Canonicalizer & @theme.tools/agent-memory Bi-Temporal Graphiti ──

export function canonicalizePromptPrefixForCaching(input: {
  readonly modelFamily: string;
  readonly systemBlocks: readonly string[];
  readonly toolNames?: readonly string[];
}): {
  readonly cacheKeySha256: string;
  readonly canonicalSystemPrefix: string;
  readonly sortedTools: readonly string[];
} {
  const normalizedBlocks = input.systemBlocks
    .map((b) => b.replace(/\r\n/g, "\n").trim())
    .filter(Boolean);
  const sortedTools = [...(input.toolNames ?? [])].map((t) => t.trim()).sort();
  const canonicalPayload = JSON.stringify({
    modelFamily: input.modelFamily.trim().toLowerCase(),
    systemBlocks: normalizedBlocks,
    tools: sortedTools,
  });
  const cacheKeySha256 = createHash("sha256").update(canonicalPayload).digest("hex");
  return {
    cacheKeySha256,
    canonicalSystemPrefix: normalizedBlocks.join("\n\n"),
    sortedTools,
  };
}

export interface BiTemporalFactEdge {
  readonly factId: string;
  readonly subjectId: string;
  readonly predicate: string;
  readonly objectValue: string;
  readonly validAtMs: number;
  readonly invalidAtMs: number | null;
  readonly ingestedAtMs: number;
  readonly supersededAtMs: number | null;
  readonly supersededByFactId: string | null;
}

export function ingestBiTemporalFact(
  ledger: readonly BiTemporalFactEdge[],
  input: {
    readonly subjectId: string;
    readonly predicate: string;
    readonly objectValue: string;
    readonly validAtMs?: number;
    readonly ingestedAtMs?: number;
  },
): {
  readonly nextLedger: BiTemporalFactEdge[];
  readonly ingestedFact: BiTemporalFactEdge;
  readonly supersededFactIds: string[];
} {
  const nowMs = input.ingestedAtMs ?? Date.now();
  const validAtMs = input.validAtMs ?? nowMs;
  const factId = `fact_${nowMs}_${fnv1aHex(`${input.subjectId}:${input.predicate}:${input.objectValue}`)}`;
  const supersededFactIds: string[] = [];

  const updated = ledger.map((edge) => {
    if (
      edge.supersededAtMs === null &&
      edge.subjectId === input.subjectId &&
      edge.predicate === input.predicate &&
      edge.objectValue !== input.objectValue
    ) {
      supersededFactIds.push(edge.factId);
      return {
        ...edge,
        invalidAtMs: edge.invalidAtMs === null ? validAtMs : Math.min(edge.invalidAtMs, validAtMs),
        supersededAtMs: nowMs,
        supersededByFactId: factId,
      };
    }
    return edge;
  });

  const ingestedFact: BiTemporalFactEdge = {
    factId,
    subjectId: input.subjectId,
    predicate: input.predicate,
    objectValue: scrubTelemetryText(input.objectValue),
    validAtMs,
    invalidAtMs: null,
    ingestedAtMs: nowMs,
    supersededAtMs: null,
    supersededByFactId: null,
  };
  return {
    nextLedger: [...updated, ingestedFact],
    ingestedFact,
    supersededFactIds,
  };
}

export function compactTelemetrySpools(homeDir = os.homedir(), maxLines = 500) {
  const logsDir = path.join(homeDir, ".agentskills", "logs");
  return maintainSpools(logsDir, maxLines, () => {
    const preserveLegacy = fs.existsSync(path.join(logsDir, "rtk-telemetry.sqlite"));
    function compact(name: string): number {
      const file = path.join(logsDir, name);
      const snapshot = readSpool(file);
      const lines = spoolLines(snapshot);
      if (preserveLegacy || lines.length <= maxLines) return lines.length;
      publishSpool(file, Buffer.from(lines.slice(-maxLines).join("\n") + "\n"), snapshot);
      return spoolLines(readSpool(file)).length;
    }
    return {
      langfuseLinesAfter: compact("langfuse-spool.jsonl"),
      eightPillarLinesAfter: compact("telemetry-8pillar-spool.jsonl"),
    };
  });
}

// ── 5. Sentry Envelope v7 Serializer with FNV-1a Fingerprint ────────────────

function fnv1aHex(input: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}

export function buildSentryEnvelopeV7(input: {
  readonly dsn: string;
  readonly message: string;
  readonly traceId: string;
  readonly spanId: string;
  readonly level?: "error" | "warning" | "info";
  readonly tags?: Record<string, string>;
  readonly extra?: Record<string, unknown>;
}): { readonly eventId: string; readonly endpointUrl: string | null; readonly envelopeBody: string; readonly fingerprintHash: string } {
  const eventId = randomBytes(16).toString("hex");
  const sentAt = new Date().toISOString();
  const cleanMsg = scrubTelemetryText(input.message);
  const fpHash = fnv1aHex(`${cleanMsg}:${input.tags?.runtime ?? "openclaw"}`);
  let endpointUrl: string | null = null;
  try {
    const u = new URL(input.dsn);
    const segs = u.pathname.split("/").filter(Boolean);
    const projectId = segs.at(-1);
    if (!projectId || !/^\d+$/.test(projectId) || !/^[a-z0-9_-]+$/i.test(u.username)
        || u.password || u.search || u.hash || !["https:", "http:"].includes(u.protocol)) throw new TypeError("Invalid DSN");
    const prefix = segs.length > 1 ? `/${segs.slice(0, -1).join("/")}` : "";
    endpointUrl = `${u.protocol}//${u.host}${prefix}/api/${projectId}/envelope/?sentry_key=${u.username}&sentry_version=7`;
  } catch {
    endpointUrl = null;
  }

  const header = JSON.stringify({
    event_id: eventId,
    sent_at: sentAt,
  });
  const itemHeader = JSON.stringify({ type: "event" });
  const itemPayload = JSON.stringify({
    event_id: eventId,
    timestamp: sentAt,
    platform: "node",
    level: input.level ?? "error",
    message: { formatted: cleanMsg },
    fingerprint: ["openclaw-fleet", scrubTelemetryText(input.tags?.runtime ?? "default"), fpHash],
    contexts: {
      trace: {
        trace_id: input.traceId,
        span_id: input.spanId,
      },
    },
    tags: scrubTelemetryPayload(input.tags ?? {}),
    extra: scrubTelemetryPayload(input.extra ?? {}),
  });

  return {
    eventId,
    endpointUrl,
    envelopeBody: `${header}\n${itemHeader}\n${itemPayload}\n`,
    fingerprintHash: fpHash,
  };
}

// ── 6. Cloudflare First-Party Telemetry Proxy Worker Generator ──────────────

export function generateCloudflareFirstPartyTelemetryWorkerSource(): string {
  return `// Install access controls before enabling private collector bindings.
// The template has no queue. A gateway failure requires a caller retry.
interface Collector {
  fetch(request: Request): Promise<Response>;
}
export interface Env {
  POSTHOG_HOST?: string;
  POSTHOG_ASSETS_HOST?: string;
  SENTRY_INGEST_URL?: string;
  CWV_INGEST_URL?: string;
  LANGFUSE_COLLECTOR?: Collector;
  AI_COLLECTOR?: Collector;
}

function failure(status: number): Response {
  return Response.json({ ok: false }, { status, headers: { "Cache-Control": "no-store" } });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;
    if (!["GET", "HEAD", "POST"].includes(request.method)) {
      return new Response(null, { status: 405, headers: { Allow: "GET, HEAD, POST" } });
    }

    async function forward(target: string, collector?: Collector): Promise<Response> {
      const endpoint = URL.parse(target);
      if (!endpoint || endpoint.protocol !== "https:" || endpoint.username || endpoint.password || endpoint.hash) {
        return failure(503);
      }
      const headers = new Headers();
      for (const key of ["accept", "content-type", "content-encoding", "traceparent", "if-none-match", "if-modified-since"]) {
        const value = request.headers.get(key);
        if (value) headers.set(key, value);
      }
      const signal = AbortSignal.timeout(2500);
      const init: RequestInit & { duplex: "half" } = {
        duplex: "half",
        method: request.method,
        headers,
        redirect: "manual",
        body: request.method === "POST" ? request.body : undefined,
        signal,
      };
      try {
        const pending = collector ? collector.fetch(new Request(endpoint, init)) : fetch(endpoint, init);
        const response = await Promise.race([
          pending,
          new Promise<never>((_, reject) => {
            signal.addEventListener("abort", () => reject(signal.reason), { once: true });
          }),
        ]);
        if (response.status >= 300 && response.status < 400 && response.status !== 304) {
          await response.body?.cancel();
          return failure(502);
        }
        const outgoing = new Headers();
        for (const key of ["content-type", "retry-after", "cache-control", "etag", "last-modified", "vary"]) {
          const value = response.headers.get(key);
          if (value) outgoing.set(key, value);
        }
        outgoing.set("X-Content-Type-Options", "nosniff");
        if (request.method === "POST") outgoing.set("Cache-Control", "no-store");
        return new Response(response.body, { status: response.status, headers: outgoing });
      } catch (error) {
        return failure(signal.aborted || (error instanceof Error && error.name === "TimeoutError") ? 504 : 502);
      }
    }

    if (path.startsWith("/ph/")) {
      const host = env.POSTHOG_HOST ?? "https://us.i.posthog.com";
      const assets = env.POSTHOG_ASSETS_HOST ?? (host === "https://us.i.posthog.com"
        ? "https://us-assets.i.posthog.com" : host === "https://eu.i.posthog.com" ? "https://eu-assets.i.posthog.com" : host);
      const base = path.startsWith("/ph/static/") ? assets : host;
      return forward((base.endsWith("/") ? base.slice(0, -1) : base) + path.slice(3) + url.search);
    }
    if (path === "/g/collect") return forward("https://www.google-analytics.com" + path + url.search);
    if (path.startsWith("/gtm/")) return forward("https://www.googletagmanager.com" + path.slice(4) + url.search);
    if (path.startsWith("/ai-gateway/")) {
      return env.AI_COLLECTOR ? forward("https://collector.internal/v1" + path.slice(11) + url.search, env.AI_COLLECTOR) : failure(503);
    }
    if (path === "/api/telemetry/sentry" || path === "/cwv/beacon" ||
        path === "/api/telemetry/langfuse" || path === "/api/public/otel/v1/traces") {
      if (request.method !== "POST") return new Response(null, { status: 405, headers: { Allow: "POST" } });
      if (path === "/api/telemetry/sentry") return env.SENTRY_INGEST_URL ? forward(env.SENTRY_INGEST_URL) : failure(503);
      if (path === "/cwv/beacon") return env.CWV_INGEST_URL ? forward(env.CWV_INGEST_URL) : failure(503);
      return env.LANGFUSE_COLLECTOR
        ? forward("https://collector.internal/api/public/otel/v1/traces", env.LANGFUSE_COLLECTOR)
        : failure(503);
    }
    return failure(404);
  },
};
`;
}

// Offline contract fixtures. No provider or fleet calls.
export function runTelemetryContractChecks(): {
  readonly scope: "offline-fixtures";
  readonly liveFleetVerified: false;
  readonly promptfooExecuted: false;
  readonly passed: boolean;
  readonly totalChecks: number;
  readonly passedChecks: number;
  readonly checks: ReadonlyArray<{ readonly id: string; readonly passed: boolean; readonly detail: string }>;
} {
  const sampleLeak = "Bearer sk-ant-oat01-secret1234567890 and user@example.com and phc_1234567890abcdef";
  const scrubbed = scrubTelemetryText(sampleLeak);
  const piiPassed =
    !scrubbed.includes("sk-ant-") && !scrubbed.includes("user@example.com") && !scrubbed.includes("phc_123");

  const tp = formatTraceparent();
  const tpPassed = /^00-[0-9a-f]{32}-[0-9a-f]{16}-01$/.test(tp);

  const consentDefault = buildGtmConsentModeV2State();
  const consentPassed =
    consentDefault.ad_storage === "denied" &&
    consentDefault.analytics_storage === "denied" &&
    consentDefault.ad_user_data === "denied" &&
    consentDefault.ad_personalization === "denied" &&
    consentDefault.security_storage === "granted";

  const sentryEnv = buildSentryEnvelopeV7({
    dsn: "https://public@sentry.io/1",
    message: "Test error with sk-proj-1234567890abcdef",
    traceId: newTraceId(),
    spanId: newSpanId(),
  });
  const sentryPassed =
    !sentryEnv.envelopeBody.includes("sk-proj-") && Boolean(sentryEnv.endpointUrl?.includes("sentry_version=7"));

  const [, traceId, spanId] = tp.split("-");
  const otlpPayload = buildLangfuseV4OtlpPayload({
    traceId,
    spanId,
    name: "openclaw-fleet:claude-2",
    providerName: "anthropic",
    requestModel: "claude-2",
    inputTokens: 120,
    outputTokens: 64,
    startTimeMs: Date.now() - 500,
    endTimeMs: Date.now(),
  });
  const otlpAudit = auditLangfuseV4Endpoint("https://us.cloud.langfuse.com/api/public/otel/v1/traces");
  const resources = otlpPayload.resourceSpans as {
    scopeSpans?: { spans?: { traceId: string; spanId: string;
      attributes?: { key: string; value: { intValue?: string } }[] }[] }[];
  }[];
  const span = resources?.[0]?.scopeSpans?.[0]?.spans?.[0];
  const tokens = (key: string) => span?.attributes?.find(attr => attr.key === key)?.value?.intValue;
  const otlpPassed =
    !otlpAudit.usesLegacyPath &&
    Array.isArray(resources) && span?.traceId === traceId && span.spanId === spanId &&
    tokens("gen_ai.usage.input_tokens") === "120" && tokens("gen_ai.usage.output_tokens") === "64" &&
    otlpAudit.requiredHeaders[LANGFUSE_INGESTION_VERSION_HEADER] === "4";

  const phPayload = buildPostHogAiGenerationPayload({
    apiKey: "phc_test",
    distinctId: "openclaw-fleet",
    traceId: tp.split("-")[1],
    traceparent: tp,
    model: "claude-2",
    provider: "anthropic",
    latencySeconds: 1.25,
    inputCharacters: 480,
    exitCode: 0,
    escalationTier: "standard",
    taskTier: "frontier",
  });
  const phBatch = (phPayload.batch as { event: string; properties: Record<string, unknown> }[]) ?? [];
  const [trace, parent, generation] = phBatch;
  const parentId = parent?.properties?.$ai_span_id;
  const phPassed =
    phBatch.length === 3 && trace.event === "$ai_trace" &&
    parent.event === "$ai_span" && generation.event === "$ai_generation" &&
    phBatch.every(row => row.properties?.$ai_trace_id === traceId) &&
    typeof parentId === "string" && parentId.length > 0 && parentId !== traceId &&
    parent.properties.$ai_parent_id === traceId && generation.properties.$ai_parent_id === parentId &&
    generation.properties.$ai_span_id !== parentId;

  const step1 = ingestBiTemporalFact([], {
    subjectId: "paperclip:tool_connections",
    predicate: "healthy_count",
    objectValue: "27",
    validAtMs: 1000,
    ingestedAtMs: 1000,
  });
  const step2 = ingestBiTemporalFact(step1.nextLedger, {
    subjectId: "paperclip:tool_connections",
    predicate: "healthy_count",
    objectValue: "30",
    validAtMs: 2000,
    ingestedAtMs: 2000,
  });
  const graphitiPassed =
    step2.supersededFactIds.length === 1 &&
    step2.nextLedger.filter((f) => f.supersededAtMs === null).length === 1;

  const vitals = rateCoreWebVitals({ LCP: 1800, INP: 120, CLS: 0.04 });
  const retry = computeTelemetryRetryBackoff({ attempts: 2 });
  const exhausted = computeTelemetryRetryBackoff({ attempts: 4 });
  const cooldowns = pruneExpiredCircuitBreakerAccounts({
    "claude-1": { trippedAtMs: 100, cooldownUntilMs: 200, reason: "429", consecutiveFailures: 3 },
    "claude-2": { trippedAtMs: 100, cooldownUntilMs: 900, reason: "429", consecutiveFailures: 1 },
  }, 500);
  const purchase = buildGa4ServerPurchaseEvent({ clientId: "fixture", transactionId: "order", value: 0, traceId });
  const purchaseParams = (purchase.events as { params: Record<string, unknown> }[])[0].params;
  const checks = [
    {
      id: "ga4-purchase-evidence",
      passed: extractGa4ClientIdFromCookie("") === null && purchaseParams.value === 0 &&
        !("engagement_time_msec" in purchaseParams) && !("gcs" in purchase) && !("gcd" in purchase),
      detail: "No shared identity, synthetic engagement or tag encodings",
    },
    { id: "pii-and-secret-redaction", passed: piiPassed, detail: scrubbed },
    { id: "w3c-otel-traceparent-level1", passed: tpPassed, detail: tp },
    { id: "gtm-consent-mode-v2-default-deny", passed: consentPassed, detail: JSON.stringify(consentDefault) },
    { id: "sentry-envelope-v7-scrubbed-fingerprint", passed: sentryPassed, detail: sentryEnv.fingerprintHash },
    {
      id: "langfuse-2500ms-circuit-breaker-contract",
      passed: MANDATORY_TELEMETRY_TIMEOUT_MS === 2500 && CIRCUIT_BREAKER_STRIKE_THRESHOLD === 3,
      detail: `timeoutMs=${MANDATORY_TELEMETRY_TIMEOUT_MS}, strikes=${CIRCUIT_BREAKER_STRIKE_THRESHOLD}`,
    },
    {
      id: "langfuse-v4-otlp-genai-schema",
      passed: otlpPassed,
      detail: `${otlpAudit.normalizedV4EndpointUrl} (x-langfuse-ingestion-version=4)`,
    },
    {
      id: "posthog-ai-tree-without-feedback",
      passed: phPassed,
      detail: phBatch.map((e) => e.event).join(" -> "),
    },
    {
      id: "bitemporal-graphiti-fact-supersession",
      passed: graphitiPassed,
      detail: `active=1, superseded=${step2.supersededFactIds.length}`,
    },
    {
      id: "otel-genai-agent-and-w3c-baggage",
      passed: formatW3cBaggage({ "paperclip.agent_id": "architect", "themetools.tier": "frontier" }).includes(
        "paperclip.agent_id=architect",
      ),
      detail: formatW3cBaggage({ "paperclip.agent_id": "architect", "themetools.tier": "frontier" }),
    },
    {
      id: "core-web-vitals-and-durable-outbox-backoff",
      passed:
        vitals.LCP?.rating === "good" && vitals.INP?.rating === "good" && vitals.CLS?.rating === "good" &&
        retry.status === "retry" && retry.delayMs === 4000 && exhausted.status === "dead_letter" && exhausted.delayMs === null,
      detail: JSON.stringify({ vitals, retry, exhausted }),
    },
    {
      id: "local-consent-gcs-fixtures",
      passed:
        encodeGoogleConsentGcsGcd(buildGtmConsentModeV2State({ analytics: false, marketing: false })).gcs === "G100" &&
        encodeGoogleConsentGcsGcd(buildGtmConsentModeV2State({ analytics: true, marketing: false })).gcs === "G101" &&
        encodeGoogleConsentGcsGcd(buildGtmConsentModeV2State({ analytics: true, marketing: true })).gcs === "G111",
      detail: "Local GCS fixtures for denied, analytics and full consent",
    },
    {
      id: "internal-schedule-and-public-env",
      passed:
        evaluateDeepSeekOffPeakWindow(Date.parse("2026-11-23T18:00:00Z")).isOffPeakUtc === true &&
        evaluateDeepSeekOffPeakWindow(Date.parse("2026-11-23T12:00:00Z")).isOffPeakUtc === false &&
        !("STRIPE_SECRET_KEY" in buildPublicObservabilityEnv({
          SENTRY_DSN: "https://pub@sentry.io/1",
          STRIPE_SECRET_KEY: "sk_live_secret",
          POSTHOG_PROJECT_API_KEY: "sk_live_bad",
        })) &&
        !("POSTHOG_PROJECT_API_KEY" in buildPublicObservabilityEnv({
          POSTHOG_PROJECT_API_KEY: "sk_live_bad",
        })),
      detail: "Internal routing window and public environment filtering",
    },
    {
      id: "circuit-breaker-expiry-pruning",
      passed:
        cooldowns.prunedAccountKeys.length === 1 && cooldowns.prunedAccountKeys[0] === "claude-1" &&
        Object.keys(cooldowns.activeAccounts).length === 1 && cooldowns.activeAccounts["claude-2"]?.cooldownUntilMs === 900,
      detail: JSON.stringify(cooldowns),
    },
    {
      id: "voicekit-17k-credits-and-elevenlabs-deprecation",
      passed:
        evaluateVoiceKitCreditRunway({ totalGrantUsd: 17000, consumedUsd: 0 }).remainingUsd === 17000 &&
        evaluateVoiceKitCreditRunway().elevenlabsEnabled === false &&
        evaluateVoiceKitCreditRunway().providerChain.join(",") === "voicekit,piper-local",
      detail: "Synthetic zero-spend calculation and configured order only. Verify local Piper before use.",
    },
    {
      id: "cloudflare-free-tier-5-waf-ratelimit-headers-contract",
      passed:
        buildCloudflareFreeTierSecurityManifest().wafCustomRulesCount === 5 &&
        buildCloudflareFreeTierSecurityManifest().rateLimitRulesCount === 1 &&
        buildCloudflareFreeTierSecurityManifest().securityHeadersCount === 4 &&
        buildCloudflareFreeTierSecurityManifest().smartTieredCache === "on",
      detail: "Local WAF, rate limit, header and tiered cache configuration",
    },

    {
      id: "cloudflare-settings-manifest",
      passed:
        buildCloudflareFreeTierSecurityManifest().liveVerified === false &&
        buildCloudflareFreeTierSecurityManifest().leakedCredentialChecks === true &&
        buildCloudflareFreeTierSecurityManifest().pageShield === true &&
        buildCloudflareFreeTierSecurityManifest().dnssec === "active" &&
        buildCloudflareFreeTierSecurityManifest().speedBrain === "on" &&
        buildCloudflareFreeTierSecurityManifest().hstsPreload === true &&
        buildCloudflareFreeTierSecurityManifest().postQuantumKeyExchange === "on",
      detail: "Local zone configuration defaults",
    },
    {
      id: "posthog-feature-flag-and-survey-telemetry-contract",
      passed:
        buildPostHogFeatureFlagAndSurveyEvents({
          distinctId: "openclaw-fleet",
          traceId: tp.split("-")[1],
          flagKey: "voice_ai_intake",
          flagValue: true,
          surveyId: "srv_1",
          surveyResponse: "VoiceKit $17k active",
        }).length === 2,
      detail: "PostHog $feature_flag_called + survey sent builders correlated to W3C traceId",
    },
    {
      id: "sentry-release-session-and-cron-checkin-envelope-contract",
      passed:
        buildSentryReleaseSessionAndCronEnvelope({
          release: "swarml.ink@2026.11.23",
          monitorSlug: "fleet-openclaw-sqlite-healer",
          status: "ok",
        }).checkInItem.type === "check_in",
      detail: "Sentry Envelope v7 session + check_in items for Release Health & Cron Monitors",
    },
    {
      id: "langfuse-v4-eval-score-and-gtm-server-tagging-headers",
      passed:
        buildLangfuseScoreEvent({
          traceId: tp.split("-")[1],
          name: "serene-confidence-gate",
          value: 9.9,
        }).dataType === "NUMERIC" &&
        buildGtmServerSideTaggingHeaders({
          containerConfigId: "GTM-THEMETOOLS",
          traceparent: tp,
        })["x-gtm-container-id"] === "GTM-THEMETOOLS",
      detail: "Numeric score and tagging header fixtures",
    },
    {
      id: "url-normalization-manifest",
      passed:
        buildCloudflareFreeTierSecurityManifest().urlNormalizationScope === "both" &&
        buildCloudflareFreeTierSecurityManifest().urlNormalizationType === "cloudflare",
      detail: "Configured URL normalization type and scope",
    },
    {
      id: "mixed-agent-observations",
      passed: evaluatePaperclipGovernanceAndWorkspaceParity().activeAgentsCount === null &&
        evaluatePaperclipGovernanceAndWorkspaceParity({activeAgents: [
          {id:"a", granted:true}, {id:"b", granted:false},
        ]}).agentsWithoutPermissions === 1,
      detail: "Missing and mixed permission fixtures",
    },
    {
      id: "cache-and-compression-manifest",
      passed:
        buildCloudflareFreeTierSecurityManifest().cacheRulesCount === 2 &&
        buildCloudflareFreeTierSecurityManifest().compressionRulesCount === 1 &&
        buildCloudflareFreeTierSecurityManifest().compressionAlgorithms[0] === "zstd" &&
        buildCloudflareFreeTierSecurityManifest().configRulesCount === 1,
      detail: "Configured cache, compression and configuration rule counts",
    },
    {
      id: "partial-repository-observations",
      passed: evaluateFleet55RepositoryMultiAxisConvergence().totalRemoteRepositories === null &&
        evaluateFleet55RepositoryMultiAxisConvergence([{id:"a", agentsMd:true}, {id:"b", agentsMd:false}]).reposWithAgentsMd === 1,
      detail: "Only observed files contribute to the count",
    },
  ];
  const passedChecks = checks.filter((c) => c.passed).length;
  return {
    scope: "offline-fixtures",
    liveFleetVerified: false,
    promptfooExecuted: false,
    passed: passedChecks === checks.length,
    totalChecks: checks.length,
    passedChecks,
    checks,
  };
}

// Compatibility aliases for callers of the former synthetic evaluation.
export const runPromptfooSyntheticFleetEval = runTelemetryContractChecks;
export const runPromptfooSyntheticEvaluation = runTelemetryContractChecks;
