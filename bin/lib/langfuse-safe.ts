#!/usr/bin/env node
/**
 * @file bin/lib/langfuse-safe.ts
 * @description Always-on Langfuse telemetry client with strict bounded timeout (default 2500ms),
 * 3-strike circuit breaker (60s cooldown), and fail-open local JSONL spool fallback so a slow or
 * unreachable Langfuse endpoint never blocks or fails an LLM call, Worker request, or agent turn.
 */

import { createHash, randomUUID } from 'node:crypto';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { scrubTelemetryPayload, scrubTelemetryText } from './telemetry-privacy.ts';
import { isRecordedInstant } from '../validate-schema-instance.ts';
import { DatabaseSync } from 'node:sqlite';

export interface LangfuseSafeConfig {
  baseUrl?: string;
  publicKey?: string;
  secretKey?: string;
  timeoutMs?: number;
  failureThreshold?: number;
  cooldownMs?: number;
  spoolFilePath?: string;
  fetchImpl?: typeof fetch;
}

export interface LangfuseTraceEvent {
  id: string;
  name: string;
  model?: string;
  input?: unknown;
  output?: unknown;
  metadata?: Record<string, unknown>;
  usage?: {
    promptTokens?: number;
    completionTokens?: number;
    totalTokens?: number;
    totalCostUsd?: number;
  };
  timestamp?: string;
}

export interface LangfuseSafeResult {
  delivered: boolean;
  spooled: boolean;
  circuitOpen: boolean;
  durationMs: number;
  status?: number;
  error?: string;
}

export interface CircuitBreakerState {
  consecutiveFailures: number;
  openedAtEpochMs: number | null;
  totalDelivered: number;
  totalSpooled: number;
  totalFallbackHits: number;
}

const DEFAULT_TIMEOUT_MS = 2500;
const DEFAULT_FAILURE_THRESHOLD = 3;
const DEFAULT_COOLDOWN_MS = 60_000;

function cleanEvent(event: LangfuseTraceEvent): LangfuseTraceEvent {
  if (
    typeof event.id !== 'string' ||
    !event.id.trim() ||
    typeof event.name !== 'string' ||
    !event.name.trim()
  ) {
    throw new TypeError('Invalid trace identity');
  }
  const timestamp = event.timestamp ?? new Date().toISOString();
  if (typeof timestamp !== 'string' || !isRecordedInstant(timestamp) || Date.parse(timestamp) < 0)
    throw new TypeError('Invalid trace timestamp');
  if (event.usage !== undefined) {
    const usage = event.usage;
    if (
      !usage ||
      typeof usage !== 'object' ||
      Array.isArray(usage) ||
      [usage.promptTokens, usage.completionTokens, usage.totalTokens].some(
        (count) => count !== undefined && (!Number.isSafeInteger(count) || count < 0),
      ) ||
      (usage.totalCostUsd !== undefined &&
        (!Number.isFinite(usage.totalCostUsd) || usage.totalCostUsd < 0))
    )
      throw new TypeError('Invalid trace usage');
  }
  const id =
    scrubTelemetryText(event.id) === event.id
      ? event.id
      : createHash('sha256').update(event.id).digest('hex');
  return {
    id,
    name: scrubTelemetryText(event.name),
    timestamp: new Date(timestamp).toISOString(),
    model: event.model === undefined ? undefined : scrubTelemetryText(event.model),
    input: scrubTelemetryPayload(event.input),
    output: scrubTelemetryPayload(event.output),
    metadata: scrubTelemetryPayload(event.metadata) as LangfuseTraceEvent['metadata'],
    usage: scrubTelemetryPayload(event.usage) as LangfuseTraceEvent['usage'],
  };
}

// Count decoded response bytes even when no Content-Length was provided.
async function responseObject(
  response: Response,
  signal: AbortSignal,
  limit = 65536,
): Promise<Record<string, unknown>> {
  if (!response.body) throw new Error('Missing response');
  const reader = response.body.getReader();
  const cancel = () => {
    void reader.cancel().catch(() => {});
  };
  signal.addEventListener('abort', cancel, { once: true });
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let text = '';
  let remaining = limit;
  try {
    for (;;) {
      signal.throwIfAborted();
      const { done, value } = await reader.read();
      signal.throwIfAborted();
      if (done) break;
      remaining -= value.byteLength;
      if (remaining < 0) throw new Error('Oversized response');
      text += decoder.decode(value, { stream: true });
    }
    const data: unknown = JSON.parse(text + decoder.decode());
    if (!data || typeof data !== 'object' || Array.isArray(data))
      throw new Error('Invalid response');
    return data as Record<string, unknown>;
  } catch (error) {
    cancel();
    throw error;
  } finally {
    signal.removeEventListener('abort', cancel);
    reader.releaseLock();
  }
}

function acceptedCloud(value: unknown): boolean {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  if (Object.keys(value).length === 0) return true;
  if (!('partialSuccess' in value) || Object.keys(value).length !== 1) return false;
  const partial = value.partialSuccess;
  if (!partial || typeof partial !== 'object' || Array.isArray(partial)) return false;
  if (Object.keys(partial).some((k) => k !== 'rejectedSpans' && k !== 'errorMessage')) return false;
  if ('errorMessage' in partial && typeof partial.errorMessage !== 'string') return false;
  return (
    !('rejectedSpans' in partial) || partial.rejectedSpans === 0 || partial.rejectedSpans === '0'
  );
}

function privateFile(file: string) {
  const stat = fs.lstatSync(file, { throwIfNoEntry: false });
  if (stat && (!stat.isFile() || stat.nlink !== 1 || (stat.mode & 0o077) !== 0))
    throw new Error('Invalid private queue');
  return !!stat;
}

function cloudTraceBody(event: LangfuseTraceEvent) {
  const traceId = createHash('sha256').update(event.id).digest('hex').slice(0, 32);
  const spanId = createHash('sha256').update('root:').update(event.id).digest('hex').slice(0, 16);
  const timeUnixNano = String(BigInt(Date.parse(event.timestamp!)) * 1_000_000n);
  const attributes = [
    ['langfuse.observation.input', event.input],
    ['langfuse.observation.output', event.output],
    ...Object.entries(event.metadata ?? {}).map(([key, value]) => [
      `langfuse.observation.metadata.${key}`,
      value,
    ]),
    ['langfuse.observation.model.name', event.model],
    [
      'langfuse.observation.usage_details',
      event.usage && {
        input: event.usage.promptTokens,
        output: event.usage.completionTokens,
        total: event.usage.totalTokens,
      },
    ],
    [
      'langfuse.observation.cost_details',
      event.usage?.totalCostUsd === undefined ? undefined : { total: event.usage.totalCostUsd },
    ],
    ['langfuse.observation.type', event.model ? 'generation' : 'span'],
  ].flatMap(([key, value]) =>
    value === undefined
      ? []
      : [
          {
            key,
            value: { stringValue: typeof value === 'string' ? value : JSON.stringify(value) },
          },
        ],
  );
  return {
    resourceSpans: [
      {
        scopeSpans: [
          {
            scope: { name: 'megabyte.workstation' },
            spans: [
              {
                traceId,
                spanId,
                name: event.name,
                kind: 1,
                startTimeUnixNano: timeUnixNano,
                endTimeUnixNano: timeUnixNano,
                attributes,
              },
            ],
          },
        ],
      },
    ],
  };
}

export class LangfuseSafeClient {
  private readonly baseUrl: string;
  private readonly cloud: boolean;
  private readonly publicKey: string;
  private readonly secretKey: string;
  private readonly timeoutMs: number;
  private readonly failureThreshold: number;
  private readonly cooldownMs: number;
  private readonly spoolFilePath: string;
  private readonly cloudQueue: boolean;
  private readonly fetchImpl: typeof fetch;
  private readonly promptCache = new Map<string, string>();

  private state: CircuitBreakerState = {
    consecutiveFailures: 0,
    openedAtEpochMs: null,
    totalDelivered: 0,
    totalSpooled: 0,
    totalFallbackHits: 0,
  };

  constructor(config: LangfuseSafeConfig = {}) {
    this.baseUrl = (
      config.baseUrl ??
      process.env.LANGFUSE_HOST ??
      process.env.LANGFUSE_BASE_URL ??
      process.env.LANGFUSE_BASEURL ??
      'https://us.cloud.langfuse.com'
    ).replace(/\/+$/, '');
    this.cloud = /^https:\/\/(?:us\.|jp\.)?cloud\.langfuse\.com$/i.test(this.baseUrl);
    this.publicKey = config.publicKey ?? process.env.LANGFUSE_PUBLIC_KEY ?? '';
    this.secretKey = config.secretKey ?? process.env.LANGFUSE_SECRET_KEY ?? '';
    const envTimeout = Number(process.env.LANGFUSE_TIMEOUT_MS ?? '');
    const timeout = config.timeoutMs ?? envTimeout;
    this.timeoutMs =
      Number.isFinite(timeout) && timeout > 0
        ? Math.max(1, Math.min(DEFAULT_TIMEOUT_MS, Math.floor(timeout)))
        : DEFAULT_TIMEOUT_MS;
    this.failureThreshold =
      Number.isSafeInteger(config.failureThreshold) && config.failureThreshold! > 0
        ? config.failureThreshold!
        : DEFAULT_FAILURE_THRESHOLD;
    this.cooldownMs =
      Number.isSafeInteger(config.cooldownMs) && config.cooldownMs! > 0
        ? config.cooldownMs!
        : DEFAULT_COOLDOWN_MS;
    const defaultSpoolDir =
      process.env.LANGFUSE_SPOOL_DIR ??
      path.join(
        process.env.XDG_CACHE_HOME ?? path.join(os.homedir(), '.cache'),
        'megabyte',
        'ai',
        'langfuse-spool',
      );
    const cloudDestination = this.publicKey
      ? createHash('sha256').update(this.baseUrl).update('\0').update(this.publicKey).digest('hex')
      : 'unbound';
    this.cloudQueue = this.cloud && config.spoolFilePath === undefined;
    const spoolName = this.cloudQueue
      ? `traces-otlp-v4-${cloudDestination}.sqlite`
      : `traces-legacy-${cloudDestination}.jsonl`;
    this.spoolFilePath = config.spoolFilePath ?? path.join(defaultSpoolDir, spoolName);
    this.fetchImpl = config.fetchImpl ?? globalThis.fetch;
  }

  public getCircuitState(): Readonly<CircuitBreakerState> {
    return { ...this.state };
  }

  public isCircuitOpen(nowMs = Date.now()): boolean {
    if (this.state.openedAtEpochMs === null) {
      return false;
    }
    if (nowMs - this.state.openedAtEpochMs >= this.cooldownMs) {
      // Half-open: allow next probe through
      this.state.openedAtEpochMs = null;
      this.state.consecutiveFailures = 0;
      return false;
    }
    return true;
  }

  private async bounded<T>(call: (signal: AbortSignal) => Promise<T>): Promise<T> {
    const signal = AbortSignal.timeout(this.timeoutMs);
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      return await Promise.race([
        call(signal),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new Error('Transport timeout')), this.timeoutMs);
        }),
      ]);
    } finally {
      clearTimeout(timer);
    }
  }

  private recordSuccess(trace = false): void {
    this.state.consecutiveFailures = 0;
    this.state.openedAtEpochMs = null;
    if (trace) this.state.totalDelivered += 1;
  }

  private recordFailure(nowMs = Date.now()): void {
    this.state.consecutiveFailures += 1;
    this.state.totalFallbackHits += 1;
    if (this.state.consecutiveFailures >= this.failureThreshold) {
      this.state.openedAtEpochMs = nowMs;
    }
  }

  private openCloudQueue(): DatabaseSync {
    fs.mkdirSync(path.dirname(this.spoolFilePath), { recursive: true, mode: 0o700 });
    try {
      fs.closeSync(fs.openSync(this.spoolFilePath, 'wx', 0o600));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
    }
    if (!privateFile(this.spoolFilePath)) throw new Error('Cloud queue must be private');
    const db = new DatabaseSync(this.spoolFilePath, { timeout: 500 });
    try {
      db.exec(`CREATE TABLE IF NOT EXISTS pending (
        sequence INTEGER PRIMARY KEY AUTOINCREMENT, payload TEXT NOT NULL,
        claim TEXT, expires INTEGER
      )`);
      return db;
    } catch (error) {
      db.close();
      throw error;
    }
  }

  private async replayCloudQueue(): Promise<{ replayed: number; remaining: number }> {
    const db = this.openCloudQueue();
    try {
      const snapshot = db
        .prepare('SELECT COALESCE(MAX(sequence), 0) AS cutoff FROM pending')
        .get()!;
      const count = () =>
        Number(db.prepare('SELECT COUNT(*) AS remaining FROM pending').get()!.remaining);
      if (!this.buildAuthHeader()) return { replayed: 0, remaining: count() };
      const claim = db.prepare(`UPDATE pending SET claim = ?, expires = ? WHERE sequence = (
        SELECT sequence FROM pending WHERE sequence > ? AND sequence <= ?
          AND (claim IS NULL OR expires <= ?) ORDER BY sequence LIMIT 1
      ) RETURNING sequence, payload`);
      let replayed = 0;
      let previous = 0;
      while (!this.isCircuitOpen()) {
        const owner = randomUUID();
        const now = Date.now();
        const row = claim.get(
          owner,
          now + this.timeoutMs + 60_000,
          previous,
          snapshot.cutoff!,
          now,
        );
        if (!row) break;
        previous = Number(row.sequence);
        let delivered = false;
        try {
          const { event } = JSON.parse(String(row.payload)) as { event: LangfuseTraceEvent };
          delivered = (await this.trace(event, false)).delivered;
        } catch {
          /* Keep malformed records without starving later rows. */
        }
        if (delivered) {
          const removed = db
            .prepare('DELETE FROM pending WHERE sequence = ? AND claim = ?')
            .run(previous, owner);
          replayed += Number(removed.changes);
        } else {
          db.prepare(
            'UPDATE pending SET claim = NULL, expires = NULL WHERE sequence = ? AND claim = ?',
          ).run(previous, owner);
        }
      }
      return { replayed, remaining: count() };
    } finally {
      db.close();
    }
  }

  private writeToSpool(event: LangfuseTraceEvent, reason: string): boolean {
    try {
      fs.mkdirSync(path.dirname(this.spoolFilePath), { recursive: true, mode: 0o700 });
      const record = JSON.stringify({
        spooledAt: new Date().toISOString(),
        reason,
        event,
      });
      if (this.cloudQueue) {
        const db = this.openCloudQueue();
        try {
          db.prepare('INSERT INTO pending (payload) VALUES (?)').run(record);
        } finally {
          db.close();
        }
      } else {
        privateFile(this.spoolFilePath);
        fs.appendFileSync(this.spoolFilePath, `${record}\n`, {
          encoding: 'utf8',
          mode: 0o600,
          flush: true,
        });
      }
      this.state.totalSpooled += 1;
      return true;
    } catch {
      return false;
    }
  }

  private buildAuthHeader(): string | null {
    if (!this.publicKey || !this.secretKey) {
      return null;
    }
    const token = Buffer.from(`${this.publicKey}:${this.secretKey}`, 'utf8').toString('base64');
    return `Basic ${token}`;
  }

  /**
   * Sends a trace/generation ingestion batch to Langfuse with a strict timeout.
   * Never throws: if Langfuse is unconfigured, down, slow, or circuit-broken,
   * attempts local fallback and reports whether persistence succeeded.
   */
  public async traceSafe(event: LangfuseTraceEvent): Promise<LangfuseSafeResult> {
    return this.trace(event, true);
  }

  private async trace(event: LangfuseTraceEvent, allowSpool: boolean): Promise<LangfuseSafeResult> {
    const startMs = Date.now();
    let enrichedEvent: LangfuseTraceEvent;
    try {
      enrichedEvent = cleanEvent(event);
    } catch {
      return {
        delivered: false,
        spooled: false,
        circuitOpen: this.isCircuitOpen(),
        durationMs: Date.now() - startMs,
        error: 'Invalid trace event',
      };
    }

    if (this.isCircuitOpen(startMs)) {
      const spooled = allowSpool && this.writeToSpool(enrichedEvent, 'circuit_open');
      return {
        delivered: false,
        spooled,
        circuitOpen: true,
        durationMs: Date.now() - startMs,
        error: 'Langfuse circuit breaker is open',
      };
    }

    const authHeader = this.buildAuthHeader();
    if (!authHeader) {
      const spooled = allowSpool && this.writeToSpool(enrichedEvent, 'missing_credentials');
      return {
        delivered: false,
        spooled,
        circuitOpen: false,
        durationMs: Date.now() - startMs,
        error: 'Langfuse credentials not present',
      };
    }

    try {
      const endpoint = this.cloud ? '/api/public/otel/v1/traces' : '/api/public/ingestion';
      const { accepted, status } = await this.bounded(async (signal) => {
        const response = await this.fetchImpl(`${this.baseUrl}${endpoint}`, {
          redirect: 'error',
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: authHeader,
            ...(this.cloud ? { 'x-langfuse-ingestion-version': '4' } : {}),
          },
          body: JSON.stringify(
            this.cloud
              ? cloudTraceBody(enrichedEvent)
              : {
                  batch: [
                    {
                      id: enrichedEvent.id,
                      type: 'trace-create',
                      timestamp: enrichedEvent.timestamp,
                      body: {
                        id: enrichedEvent.id,
                        name: enrichedEvent.name,
                        input: enrichedEvent.input,
                        output: enrichedEvent.output,
                        metadata: {
                          ...enrichedEvent.metadata,
                          model: enrichedEvent.model,
                          usage: enrichedEvent.usage,
                        },
                      },
                    },
                  ],
                },
          ),
          signal,
        });
        let accepted = false;
        if (this.cloud && response.status === 200) {
          accepted = acceptedCloud(await responseObject(response, signal));
        } else if (!this.cloud && response.status === 207) {
          const result = await responseObject(response, signal);
          accepted =
            Array.isArray(result?.errors) &&
            result.errors.length === 0 &&
            Array.isArray(result?.successes) &&
            result.successes.length === 1 &&
            result.successes[0]?.id === enrichedEvent.id &&
            result.successes[0]?.status === 201;
        } else if (!this.cloud && response.status === 200) {
          const result = await responseObject(response, signal);
          accepted = result?.status === 'ok' && Object.keys(result).length === 1;
        } else {
          void response.body?.cancel().catch(() => {});
        }
        return { accepted, status: response.status };
      });
      if (!accepted) {
        this.recordFailure();
        const spooled = allowSpool && this.writeToSpool(enrichedEvent, `http_${status}`);
        return {
          delivered: false,
          spooled,
          circuitOpen: this.isCircuitOpen(),
          durationMs: Date.now() - startMs,
          status,
          error: `Langfuse ingestion did not confirm the trace (HTTP ${status})`,
        };
      }

      this.recordSuccess(true);
      return {
        delivered: true,
        spooled: false,
        circuitOpen: false,
        durationMs: Date.now() - startMs,
        status,
      };
    } catch {
      this.recordFailure();
      const message = 'Trace transport or response validation failed';
      const spooled = allowSpool && this.writeToSpool(enrichedEvent, message);
      return {
        delivered: false,
        spooled,
        circuitOpen: this.isCircuitOpen(),
        durationMs: Date.now() - startMs,
        error: message,
      };
    }
  }

  /**
   * Fetches a managed prompt from Langfuse with a strict timeout and falls back
   * to cached or provided default prompt text if Langfuse is down.
   */
  public async getPromptWithFallback(promptName: string, fallbackPrompt: string): Promise<string> {
    if (this.isCircuitOpen()) {
      this.state.totalFallbackHits += 1;
      return this.promptCache.get(promptName) ?? fallbackPrompt;
    }

    const authHeader = this.buildAuthHeader();
    if (!authHeader) {
      this.state.totalFallbackHits += 1;
      return this.promptCache.get(promptName) ?? fallbackPrompt;
    }

    try {
      const url = `${this.baseUrl}/api/public/v2/prompts/${encodeURIComponent(promptName)}`;
      const payload = await this.bounded(async (signal) => {
        const response = await this.fetchImpl(url, {
          method: 'GET',
          redirect: 'error',
          headers: { Accept: 'application/json', Authorization: authHeader },
          signal,
        });
        if (!response.ok) {
          void response.body?.cancel().catch(() => {});
          throw new Error('Prompt unavailable');
        }
        return responseObject(response, signal, 1024 * 1024);
      });
      if (
        (payload.name === undefined || payload.name === promptName) &&
        (payload.type === undefined || payload.type === 'text') &&
        typeof payload.prompt === 'string' &&
        payload.prompt.trim().length > 0
      ) {
        this.promptCache.set(promptName, payload.prompt);
        this.recordSuccess();
        return payload.prompt;
      }

      this.recordFailure();
      return this.promptCache.get(promptName) ?? fallbackPrompt;
    } catch {
      this.recordFailure();
      return this.promptCache.get(promptName) ?? fallbackPrompt;
    }
  }

  /**
   * Probes `/api/public/health` with a strict bounded timeout. Never throws.
   */
  public async probeHealth(): Promise<{
    healthy: boolean;
    latencyMs: number;
    status?: number;
    circuitOpen: boolean;
    error?: string;
  }> {
    const startMs = Date.now();
    try {
      const { status, healthy } = await this.bounded(async (signal) => {
        const response = await this.fetchImpl(`${this.baseUrl}/api/public/health`, {
          method: 'GET',
          signal,
          redirect: 'error',
        });
        if (response.status !== 200) {
          void response.body?.cancel().catch(() => {});
          return { status: response.status, healthy: false };
        }
        const payload = await responseObject(response, signal);
        return { status: response.status, healthy: payload.status === 'OK' };
      });
      if (healthy) {
        this.state.consecutiveFailures = 0;
        this.state.openedAtEpochMs = null;
      } else {
        this.recordFailure();
      }
      return {
        healthy,
        latencyMs: Date.now() - startMs,
        status,
        circuitOpen: this.isCircuitOpen(),
      };
    } catch {
      this.recordFailure();
      return {
        healthy: false,
        latencyMs: Date.now() - startMs,
        circuitOpen: this.isCircuitOpen(),
        error: 'Health probe failed',
      };
    }
  }

  /**
   * Replays locally spooled traces when Langfuse recovers.
   */
  public async replaySpool(): Promise<{ replayed: number; remaining: number }> {
    const file = this.spoolFilePath;
    const pending = file + '.replaying';
    if (this.cloudQueue)
      return fs.existsSync(file) ? this.replayCloudQueue() : { replayed: 0, remaining: 0 };
    const lines = (name: string) =>
      privateFile(name) ? fs.readFileSync(name, 'utf8').split('\n').filter(Boolean) : [];
    const count = () => lines(file).length + lines(pending).length;
    if (!this.buildAuthHeader() || !count()) return { replayed: 0, remaining: count() };

    // Readers share a process-independent lock. Producers only append to the active file.
    const lock = file + '.replay.sqlite';
    if (!privateFile(lock)) fs.closeSync(fs.openSync(lock, 'a', 0o600));
    const db = new DatabaseSync(lock, { timeout: 0 });
    try {
      try {
        db.exec('BEGIN IMMEDIATE');
      } catch (error) {
        if ((error as { errcode?: number }).errcode === 5)
          return { replayed: 0, remaining: count() };
        throw error;
      }
      // Resume a previous interrupted drain before touching new arrivals.
      if (!privateFile(pending)) {
        if (!privateFile(file)) return { replayed: 0, remaining: 0 };
        fs.renameSync(file, pending);
      }
      fs.closeSync(fs.openSync(file, 'a', 0o600));
      const retained: string[] = [];
      let replayed = 0;
      for (const line of lines(pending)) {
        try {
          const parsed = JSON.parse(line) as { event?: LangfuseTraceEvent };
          if (
            parsed.event &&
            !this.isCircuitOpen() &&
            (await this.trace(parsed.event, false)).delivered
          ) {
            replayed++;
            continue;
          }
        } catch {
          /* Preserve malformed records for operator review. */
        }
        retained.push(line);
      }
      if (retained.length) {
        privateFile(file);
        fs.appendFileSync(file, retained.join('\n') + '\n', {
          encoding: 'utf8',
          mode: 0o600,
          flush: true,
        });
      }
      fs.unlinkSync(pending);
      return { replayed, remaining: count() };
    } finally {
      db.close();
    }
  }
}
