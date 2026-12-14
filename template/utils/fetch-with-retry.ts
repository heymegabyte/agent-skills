/**
 * fetch-with-retry.ts — Production-grade fetch wrapper for CF Workers + Node
 *
 * Zero external dependencies. Workers-compatible (no Node-only APIs).
 * Exponential backoff, circuit breaker, idempotency-key injection.
 *
 * @module fetch-with-retry
 */

// ---------------------------------------------------------------------------
// Error types
// ---------------------------------------------------------------------------

/**
 * Thrown when no attempts remain after a transport failure. HTTP errors return a Response.
 *
 * @example
 *   throw new FetchRetryExhaustedError('https://api.example.com', 3, 503);
 *   // Error: fetch https://api.example.com failed after 3 attempt(s) (last status 503)
 */
export class FetchRetryExhaustedError extends Error {
  readonly url: string;
  readonly attempts: number;
  readonly lastStatus: number | null;

  constructor(url: string, attempts: number, lastStatus: number | null, cause?: unknown) {
    super(
      `fetch ${url} failed after ${attempts} attempt(s)` +
        (lastStatus != null ? ` (last status ${lastStatus})` : ""),
    );
    this.name = "FetchRetryExhaustedError";
    this.url = url;
    this.attempts = attempts;
    this.lastStatus = lastStatus;
    if (cause !== undefined) this.cause = cause;
  }
}

/**
 * Thrown when a Promise exceeds the configured timeout.
 *
 * @example
 *   throw new TimeoutError(5000);
 *   // Error: Promise timed out after 5000ms
 */
export class TimeoutError extends Error {
  readonly ms: number;

  constructor(ms: number) {
    super(`Promise timed out after ${ms}ms`);
    this.name = "TimeoutError";
    this.ms = ms;
  }
}

/**
 * Thrown when an open circuit rejects a call or a recovery probe is already pending.
 *
 * @example
 *   throw new CircuitOpenError('payments-api');
 *   // Error: Circuit "payments-api" is OPEN — call rejected
 */
export class CircuitOpenError extends Error {
  readonly circuitName: string;

  constructor(name: string) {
    super(`Circuit "${name}" is OPEN — call rejected`);
    this.name = "CircuitOpenError";
    this.circuitName = name;
  }
}

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface RetryOptions {
  /** Maximum number of retry attempts (default: 3). */
  retries?: number;
  /** Base delay in ms between retries (default: 250). */
  baseDelayMs?: number;
  /** Maximum delay in ms (default 5000). A longer Retry-After returns the response. */
  maxDelayMs?: number;
  /** Jitter factor 0–1 applied to local backoff (default: 0.2). */
  jitter?: number;
  /**
   * Auto-inject an idempotency key header on POST/PUT/PATCH requests.
   * Use only with servers that deduplicate requests. Reuse a caller key or generate one UUID v4.
   */
  idempotent?: boolean;
  /** Either this signal or init.signal can cancel attempts and backoff. */
  signal?: AbortSignal;
}

type CircuitState = "CLOSED" | "OPEN" | "HALF_OPEN";

export interface CircuitBreakerOptions {
  /** Number of consecutive failures before opening (default: 5). */
  failureThreshold?: number;
  /** Milliseconds to stay OPEN before moving to HALF_OPEN (default: 30_000). */
  cooldownMs?: number;
  /**
   * Predicate to classify a response as a failure.
   * Defaults to `isRetryable(response)`.
   */
  isFailure?: (response: Response) => boolean;
}

interface CircuitBreakerInstance {
  /** Execute a fetch factory under circuit-breaker control. */
  execute(fetchFn: () => Promise<Response>): Promise<Response>;
  /** Current circuit state. */
  readonly state: CircuitState;
  /** Reset the breaker to CLOSED with zero failure count. */
  reset(): void;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const MAX_TIMER_MS = 2_147_483_647;

function checkInteger(value: number, field: string, min = 0, max = Number.MAX_SAFE_INTEGER): void {
  if (!Number.isSafeInteger(value) || value < min || value > max) {
    throw new RangeError(`${field} must be an integer between ${min} and ${max}`);
  }
}

/** Backoff consumes no timer or listener once it settles. */
function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    signal?.throwIfAborted();
    const id = setTimeout(() => {
      signal?.removeEventListener("abort", cancel);
      resolve();
    }, ms);
    function cancel() {
      clearTimeout(id);
      reject(signal?.reason);
    }
    signal?.addEventListener("abort", cancel, { once: true });
  });
}

/**
 * Returns `true` when a response status warrants a retry.
 *
 * Retryable statuses: 408, 429, 502, 503, 504.
 * Request replay safety and Retry-After are separate decisions.
 *
 * @example
 *   const res = await fetch("/api");
 *   if (isRetryable(res)) {
 *     // Check replay safety before trying again.
 *   }
 */
export function isRetryable(response: Response): boolean {
  return [408, 429, 502, 503, 504].includes(response.status);
}

/**
 * Parse the `Retry-After` header and return a delay in ms, or `null` if absent.
 * Handles both integer seconds and HTTP-date strings.
 *
 * @internal
 */
function retryAfterMs(response: Response): number | null {
  const header = response.headers.get("Retry-After")?.trim();
  if (!header) return null;
  if (/^[0-9]+$/.test(header)) return Number(header) * 1000;
  // Restrict Date.parse to HTTP date shapes. It also accepts strings such as "-1" and "0.5".
  const modern = /^[a-z]{3}, [0-9]{2} [a-z]{3} [0-9]{4} [0-9]{2}:[0-9]{2}:[0-9]{2} GMT$/i;
  const obsolete = /^[a-z]+, [0-9]{2}-[a-z]{3}-[0-9]{2} [0-9]{2}:[0-9]{2}:[0-9]{2} GMT$/i;
  const asctime = /^[a-z]{3} [a-z]{3} [ 0-9][0-9] [0-9]{2}:[0-9]{2}:[0-9]{2} [0-9]{4}$/i;
  if (!modern.test(header) && !obsolete.test(header) && !asctime.test(header)) return null;
  const date = Date.parse(asctime.test(header) ? header + " GMT" : header);
  return Number.isNaN(date) ? null : Math.max(0, date - Date.now());
}

// ---------------------------------------------------------------------------
// withTimeout
// ---------------------------------------------------------------------------

/**
 * Race `promise` against a timeout.
 * Rejects with `TimeoutError` if `ms` elapses first. The underlying operation continues.
 *
 * @example
 *   const data = await withTimeout(fetch("/slow-api"), 5000);
 */
export function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  checkInteger(ms, "withTimeout: ms", 1, MAX_TIMER_MS);
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new TimeoutError(ms)), ms);
    promise.then(
      (v) => {
        clearTimeout(timer);
        resolve(v);
      },
      (e) => {
        clearTimeout(timer);
        reject(e);
      },
    );
  });
}

// ---------------------------------------------------------------------------
// circuitBreaker
// ---------------------------------------------------------------------------

/** Registry so each named breaker is a singleton. */
const _breakers = new Map<string, CircuitBreakerInstance>();

/**
 * Create or retrieve an isolate-local breaker. Use a bounded set of names. First configuration wins.
 *
 * State machine:
 *   CLOSED  → normal operation; failures increment counter
 *   OPEN    → rejects all calls with `CircuitOpenError`
 *   HALF_OPEN → allows a single probe call; success → CLOSED, failure → OPEN
 *
 * @example
 *   const cb = circuitBreaker("payments-api", { failureThreshold: 3 });
 *   const res = await cb.execute(() => fetch("https://pay.example.com/charge"));
 */
export function circuitBreaker(
  name: string,
  opts: CircuitBreakerOptions = {},
): CircuitBreakerInstance {
  if (_breakers.has(name)) return _breakers.get(name)!;

  const failureThreshold = opts.failureThreshold ?? 5;
  const cooldownMs = opts.cooldownMs ?? 30_000;
  const isFailure = opts.isFailure ?? isRetryable;

  checkInteger(failureThreshold, "failureThreshold", 1);
  checkInteger(cooldownMs, "cooldownMs");
  let generation = 0;
  let state: CircuitState = "CLOSED";
  let failures = 0;
  let openedAt = 0;

  function record(start: number, failed: boolean) {
    if (start !== generation) return;
    if (!failed) {
      failures = 0;
      state = "CLOSED";
    } else if (++failures >= failureThreshold || state === "HALF_OPEN") {
      generation++;
      state = "OPEN";
      openedAt = Date.now();
    }
  }

  const instance: CircuitBreakerInstance = {
    get state() {
      return state;
    },

    reset() {
      generation++;
      state = "CLOSED";
      failures = 0;
      openedAt = 0;
    },

    async execute(fetchFn) {
      if (state === "HALF_OPEN" || (state === "OPEN" && Date.now() - openedAt < cooldownMs)) {
        throw new CircuitOpenError(name);
      }
      if (state === "OPEN") state = "HALF_OPEN";
      const start = generation;
      try {
        const response = await fetchFn();
        record(start, isFailure(response));
        return response;
      } catch (error) {
        record(start, true);
        throw error;
      }
    },
  };

  _breakers.set(name, instance);
  return instance;
}

// ---------------------------------------------------------------------------
// fetchWithRetry
// ---------------------------------------------------------------------------

/**
 * Retry buffered requests on transport errors or 408/429/502/503/504 responses.
 * Replay POST and PATCH only with a server-supported Idempotency-Key or idempotent opt-in.
 * A stream, an unkeyed write or an unknown method gets one attempt.
 * Retry-After takes precedence over local jitter. A final HTTP response belongs to the caller.
 *
 * @example
 *   const res = await fetchWithRetry("https://api.example.com/data", {
 *     method: "POST",
 *     body: JSON.stringify({ key: "value" }),
 *     headers: { "Content-Type": "application/json" },
 *   }, { retries: 3, idempotent: true });
 *   const data = await res.json();
 */
export async function fetchWithRetry(
  url: string | URL,
  init: RequestInit = {},
  opts: RetryOptions = {},
): Promise<Response> {
  // Snapshot top-level options once. Callers must keep buffered body contents stable.
  init = { ...init };
  const retries = opts.retries ?? 3;
  const baseDelayMs = opts.baseDelayMs ?? 250;
  const maxDelayMs = opts.maxDelayMs ?? 5_000;
  const jitter = opts.jitter ?? 0.2;
  checkInteger(retries, "retries", 0, Number.MAX_SAFE_INTEGER - 1);
  checkInteger(baseDelayMs, "baseDelayMs", 0, MAX_TIMER_MS);
  checkInteger(maxDelayMs, "maxDelayMs", 0, MAX_TIMER_MS);
  if (!Number.isFinite(jitter) || jitter < 0 || jitter > 1) {
    throw new RangeError("jitter must be between 0 and 1");
  }

  const signal = init.signal && opts.signal && init.signal !== opts.signal
    ? AbortSignal.any([init.signal, opts.signal])
    : init.signal ?? opts.signal;
  signal?.throwIfAborted();
  const method = (init.method ?? "GET").toUpperCase();
  const headers = new Headers(init.headers);
  if (opts.idempotent && ["POST", "PUT", "PATCH"].includes(method) && !headers.get("Idempotency-Key")) {
    headers.set("Idempotency-Key", crypto.randomUUID());
  }

  const repeatable = ["GET", "HEAD", "OPTIONS", "PUT", "DELETE"].includes(method)
    || (["POST", "PATCH"].includes(method) && Boolean(headers.get("Idempotency-Key")));
  const stream = typeof init.body === "object" && init.body !== null
    && ("getReader" in init.body || Symbol.asyncIterator in init.body);
  const attempts = repeatable && !stream ? retries + 1 : 1;
  const target = url.toString();
  let lastStatus: number | null = null;
  let backoff = Math.min(baseDelayMs, maxDelayMs);

  for (let attempt = 1; ; attempt++) {
    signal?.throwIfAborted();
    let response: Response | undefined;
    try {
      response = await fetch(target, { ...init, headers, signal });
    } catch (error) {
      signal?.throwIfAborted();
      if (error instanceof Error && error.name === "AbortError") throw error;
      if (attempt >= attempts) {
        throw new FetchRetryExhaustedError(target, attempt, lastStatus, error);
      }
    }

    let delay: number | null = null;
    if (response) {
      lastStatus = response.status;
      if (attempt >= attempts || !isRetryable(response)) return response;
      delay = retryAfterMs(response);
      if (delay !== null && delay > maxDelayMs) return response;
      // A tee can defer cancellation until the other reader finishes.
      void response.body?.cancel().catch(() => {});
    }
    delay ??= Math.min(maxDelayMs, Math.round(backoff * (1 + (Math.random() - 0.5) * jitter)));
    await sleep(delay, signal);
    backoff = Math.min(maxDelayMs, backoff * 2);
  }
}
