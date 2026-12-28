/**
 * Worker and Node helpers for request keys and completed JSON response lookup.
 * Issue one key per logical operation and reuse it on retries. Scope storage by
 * caller and operation. Check request fingerprints before replaying results.
 * A KV lookup cannot reserve a key or guarantee exactly-once execution.
 *
 * @module idempotency
 */

/** A required method lacks an operation key.
 * @example new MissingIdempotencyKeyError("POST")
 */
export class MissingIdempotencyKeyError extends Error {
  readonly method: string;

  constructor(method: string) {
    super(method + " request must include an Idempotency-Key header");
    this.name = "MissingIdempotencyKeyError";
    this.method = method;
  }
}

/** A supplied operation key violates local policy.
 * @example new InvalidIdempotencyKeyError("", "empty key")
 */
export class InvalidIdempotencyKeyError extends Error {
  readonly key: string;
  readonly reason: string;

  constructor(key: string, reason: string) {
    super("Invalid Idempotency-Key: " + reason);
    this.name = "InvalidIdempotencyKeyError";
    this.key = key;
    this.reason = reason;
  }
}

/** A completed-result lookup or renewal failed.
 * @example new IdempotencyKVError("example:order:1", "get")
 */
export class IdempotencyKVError extends Error {
  readonly key: string;
  readonly op: "get" | "put";

  constructor(key: string, op: "get" | "put", cause?: unknown) {
    super("KV " + op + " failed for idempotency key", { cause });
    this.name = "IdempotencyKVError";
    this.key = key;
    this.op = op;
  }
}

export interface GenerateIdempotencyKeyOpts {
  /** Defaults to v7 for compatibility. Select v4 for opaque provider keys. */
  format?: "v7" | "v4";
  /** A nonempty prefix adds one underscore before the UUID. */
  prefix?: string;
}

export interface HonoContextLike {
  req: {
    method: string;
    header(name: string): string | undefined;
  };
  json(body: unknown, status?: number): Response;
}

export interface KVNamespaceLike {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, opts?: { expirationTtl?: number }): Promise<void>;
}

export type IdempotencyCheckResult<T> =
  | { hit: true; cached: T }
  | { hit: false; cached: null };

const MAX_KEY_LENGTH = 255;
const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH"]);
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-([47])[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Validate canonical hyphenated text, including RFC 9562 version and variant.
 * @example isUUIDv4(uuidv4())
 */
export function isUUIDv4(value: unknown): value is string {
  return typeof value === "string" && UUID_PATTERN.exec(value)?.[1] === "4";
}

/** Validate canonical version 7 text.
 * @example isUUIDv7(uuidv7())
 */
export function isUUIDv7(value: unknown): value is string {
  return typeof value === "string" && UUID_PATTERN.exec(value)?.[1] === "7";
}

/** Generate an opaque version 4 identifier.
 * @example const requestId = uuidv4()
 */
export function uuidv4(): string {
  return crypto.randomUUID();
}

let lastMs = -1;
let sequence = 0;

/**
 * RFC 9562 sections 5.7 and 6.2, method 1. Order is local to this module.
 * The timestamp can lead the clock after rollback or counter exhaustion.
 * @example const eventId = uuidv7()
 */
export function uuidv7(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  const view = new DataView(bytes.buffer);
  const now = Date.now();
  if (now > lastMs || sequence === 0xfff) {
    lastMs = Math.max(now, lastMs + 1);
    // Seed 11 bits. Reserve the top counter bit for additional calls.
    sequence = view.getUint16(6) & 0x7ff;
  } else {
    sequence++;
  }

  // 48-bit big-endian Unix milliseconds followed by version and counter.
  view.setUint16(0, Math.floor(lastMs / 0x100000000));
  view.setUint32(2, lastMs);
  view.setUint16(6, 0x7000 | sequence);
  view.setUint8(8, (view.getUint8(8) & 0x3f) | 0x80); // Variant 10, then 62 random bits.
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join("-");
}

/** Generate a bare key. For a structured HTTP field, quote it with JSON.stringify.
 * @example generateIdempotencyKey({ format: "v4" })
 */
export function generateIdempotencyKey(opts: GenerateIdempotencyKeyOpts = {}): string {
  const { format = "v7", prefix } = opts;
  if (format !== "v4" && format !== "v7") throw new TypeError("Expected v4 or v7");
  const id = format === "v7" ? uuidv7() : uuidv4();
  if (!prefix) return id;
  const key = prefix + "_" + id;
  if (parseIdempotencyKey(key) !== key) {
    throw new InvalidIdempotencyKeyError(key, "prefix changes during header parsing");
  }
  return key;
}

/**
 * Accept one RFC 9651 string without parameters, or a bare printable ASCII
 * key for existing clients. Preserve quoted spaces and decode only valid
 * escapes. Bound decoded keys to 255 bytes as a local interoperability rule.
 * @example parseIdempotencyKey('"order-1"')
 */
export function parseIdempotencyKey(headerValue: string | null | undefined): string | null {
  if (headerValue == null) return null;
  const value = headerValue.replace(/^[ \t]+|[ \t]+$/g, "");
  if (!value) return null;
  let key = value;
  if (value.startsWith('"')) {
    if (!/^"(?:[\x20-\x21\x23-\x5b\x5d-\x7e]|\\["\\])*"$/.test(value)) {
      throw new InvalidIdempotencyKeyError(value, "malformed quoted string");
    }
    key = value.slice(1, -1).replace(/\\(["\\])/g, "$1");
  } else if (/[^\x20-\x7e]|[,"\\]/.test(value)) {
    throw new InvalidIdempotencyKeyError(value, "expected one printable ASCII key");
  }
  if (key.length > MAX_KEY_LENGTH) {
    throw new InvalidIdempotencyKeyError(key.slice(0, 40), "exceeds maximum length of 255 bytes");
  }
  return key || null;
}

/** Local POST, PUT and PATCH policy. Return the 400 response or continue on null.
 * @example const errorResponse = requireIdempotencyKey(context)
 */
export function requireIdempotencyKey(c: HonoContextLike): Response | null {
  const method = c.req.method.toUpperCase();
  if (!MUTATING_METHODS.has(method)) return null;
  try {
    if (parseIdempotencyKey(c.req.header("Idempotency-Key")) === null) {
      return c.json({
        error: "missing_idempotency_key",
        message: method + " requests must include an Idempotency-Key header",
      }, 400);
    }
  } catch (error) {
    if (!(error instanceof InvalidIdempotencyKeyError)) throw error;
    return c.json({ error: "invalid_idempotency_key", message: error.message }, 400);
  }
  return null;
}

/**
 * Read a completed result using a scoped KV storage key. Misses can be stale.
 * Serialize side effects separately, for example with a Durable Object, and
 * validate cached data against the expected schema before using it.
 *
 * Reads leave expiration unchanged by default. To retain the previous sliding
 * renewal, pass 86400 explicitly. Only renew immutable results because a stale
 * read can overwrite a newer value. Renewal is best effort and subject to
 * Workers KV write limits. Corrupt JSON is a read failure, never a cache miss.
 * @example const prior = await idempotencyCheck(kv, "example:orders:create:1")
 */
export async function idempotencyCheck<T>(
  kv: KVNamespaceLike,
  key: string,
  ttl?: number,
): Promise<IdempotencyCheckResult<T>> {
  if (!key || key === "." || key === ".." || new TextEncoder().encode(key).length > 512) {
    throw new InvalidIdempotencyKeyError(key, "invalid Workers KV storage key");
  }
  if (ttl !== undefined && (!Number.isSafeInteger(ttl) || ttl < 60)) {
    throw new RangeError("Renewal TTL must be an integer of at least 60 seconds");
  }
  let raw: string | null;
  let cached: T;
  try {
    raw = await kv.get(key);
    if (raw === null) return { hit: false, cached: null };
    cached = JSON.parse(raw) as T;
  } catch (cause) {
    throw new IdempotencyKVError(key, "get", cause);
  }

  if (ttl !== undefined) {
    try {
      await kv.put(key, raw, { expirationTtl: ttl });
    } catch {
      // A failed optional renewal does not invalidate an already decoded hit.
    }
  }
  return { hit: true, cached };
}
