/**
 * scrub-pii.ts — PII scrubbing utilities for CF Workers + Node
 *
 * Uses Web Crypto (`crypto.subtle.digest`) — zero runtime deps, Workers-compatible.
 * See `rules/pii-handling-discipline.md` for when each function applies.
 *
 * @module scrub-pii
 *
 * Rule of thumb:
 *   - Audit/event log rows  → hashEmail() / hashIp() / scrubPii()
 *   - Unstructured strings  → redactPii()  (logging, error messages, AI prompts)
 *   - Never store plaintext PII in audit tables, logs, or analytics events.
 */

// ---------------------------------------------------------------------------
// Core: SHA-256 hex digest via Web Crypto
// ---------------------------------------------------------------------------

async function sha256Hex(input: string): Promise<string> {
  const encoded = new TextEncoder().encode(input);
  const buffer = await crypto.subtle.digest("SHA-256", encoded);
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

// ---------------------------------------------------------------------------
// hashEmail
// ---------------------------------------------------------------------------

/**
 * Produce a SHA-256 hex digest of a normalized email address.
 *
 * Use this before storing any email reference in:
 *   login_attempts, deletion_audit, security_events, payment_events,
 *   admin_action_log, webhook_delivery_log.
 *
 * The result is deterministic for the same email — useful for JOIN lookups
 * without retaining the plaintext.
 *
 * @example
 *   const emailHash = await hashEmail("  Brian@Example.COM  ");
 *   // The local identity policy treats email case variants as equivalent.
 */
export async function hashEmail(email: string): Promise<string> {
  const normalized = email.trim().toLowerCase();
  return sha256Hex(normalized);
}

// ---------------------------------------------------------------------------
// hashIp
// ---------------------------------------------------------------------------

/**
 * Produce a SHA-256 hex digest of a normalized IP address.
 *
 * Accepts IPv4 ("1.2.3.4") or IPv6. Normalizes IPv4 by trimming whitespace.
 * IPv6 hex digits are lowercased. Compressed and expanded forms remain distinct.
 *
 * Use in security_events, login_attempts, rate-limit audit rows.
 *
 * @example
 *   const ipHash = await hashIp("192.168.1.1");
 */
export async function hashIp(ip: string): Promise<string> {
  const normalized = ip.trim().toLowerCase();
  return sha256Hex(normalized);
}

// ---------------------------------------------------------------------------
// scrubPii
// ---------------------------------------------------------------------------

/**
 * Clone an object and replace named fields with their SHA-256 hash,
 * appending `_sha256` to the key and removing the original plaintext key.
 *
 * Pass a flat, validated allowlist of columns. Unselected values pass through.
 * Selected nullish values are omitted. Empty strings, nonstrings and output
 * collisions reject the whole operation. Never log the original on failure.
 *
 * @example
 *   const row = { email: "a@b.com", ip: "1.2.3.4", action: "login" };
 *   const safe = await scrubPii(row, ["email", "ip"]);
 *   // Only action, email_sha256 and ip_sha256 remain.
 *
 * @param obj    The source object (not mutated).
 * @param fields Keys whose values should be hashed. Values must be strings.
 */
export async function scrubPii<T extends Record<string, unknown>>(
  obj: T,
  fields: readonly (keyof T & string)[],
): Promise<Record<string, unknown>> {
  if (!obj || typeof obj !== "object" || Array.isArray(obj) || !Array.isArray(fields)) {
    throw new TypeError("Expected an audit row and a field list");
  }
  const result: Record<string, unknown> = { ...obj };
  const selected = new Set<string>(fields);
  const inputs: [string, string][] = [];
  for (const field of selected) {
    if (typeof field !== "string" || !field.trim()) throw new TypeError("Invalid audit field");
    if (!Object.hasOwn(result, field)) continue;
    const output = field + "_sha256";
    if (selected.has(output) || Object.hasOwn(result, output)) {
      throw new TypeError("Conflicting audit columns");
    }
    const value = result[field];
    delete result[field];
    if (value == null) continue;
    if (typeof value !== "string" || !value.trim()) {
      throw new TypeError("Expected nonempty audit text");
    }
    inputs.push([field, value]);
  }

  const hashes = await Promise.all(inputs.map(([field, value]) => {
    if (/(?:^|_)email$/i.test(field)) return hashEmail(value);
    if (/(?:^|_)ip(?:_address)?$/i.test(field)) return hashIp(value);
    return sha256Hex(value.trim());
  }));
  inputs.forEach(([field], i) => {
    result[field + "_sha256"] = hashes[i];
  });
  return result;
}

// ---------------------------------------------------------------------------
// redactPii
// ---------------------------------------------------------------------------

/** Regex patterns for common PII in unstructured text. */
const EMAIL_RE = /[a-zA-Z0-9.!#$%&'*+/=?^_\x60{|}~\-]{1,64}@[a-zA-Z0-9.\-]{1,253}\.[a-zA-Z]{2,63}/g;
const PHONE_RE =
  /(\+?1[\s.-]?)?\(?\d{3}\)?[\s.\-]?\d{3}[\s.\-]?\d{4}(?:\s?(?:x|ext)\.?\s?\d{1,5})?/gi;
const SSN_RE = /\b\d{3}[- ]?\d{2}[- ]?\d{4}\b/g;

/**
 * Replace PII patterns in an unstructured string with placeholder tokens.
 *
 * Best effort for common ASCII email and US phone/SSN formats only.
 * Omit raw payloads, secrets and unknown text from logs even after masking.
 *
 * Redacts: email addresses → `[email]`, phone numbers → `[phone]`,
 *          US Social Security Numbers → `[ssn]`.
 *
 * @example
 *   redactPii("Contact brian@example.com or call 555-867-5309.");
 *   // "Contact [email] or call [phone]."
 */
export function redactPii(text: string): string {
  return text
    .replace(EMAIL_RE, "[email]")
    .replace(PHONE_RE, "[phone]")
    .replace(SSN_RE, "[ssn]");
}
