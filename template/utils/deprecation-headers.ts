/**
 * API lifecycle signals for Fetch and Hono. Deprecation follows RFC 9745.
 * Sunset follows RFC 8594. Both fields have one-second precision.
 * @module deprecation-headers
 */

/**
 * Identifies the field that could not be serialized or parsed.
 * @example new DeprecationDateParseError("invalid", "Sunset")
 */
export class DeprecationDateParseError extends Error {
  readonly raw: string;
  readonly field: "Deprecation" | "Sunset";

  constructor(raw: string, field: "Deprecation" | "Sunset") {
    super(`Invalid ${field} date: "${raw}"`);
    this.name = "DeprecationDateParseError";
    this.raw = raw;
    this.field = field;
  }
}

/** Pass dates as Date objects, YYYY-MM-DD or ISO timestamps with an explicit offset. */
export interface DeprecationOptions {
  /** Omission and true announce deprecation now. Prefer a fixed date for stable responses. */
  deprecation?: true | Date | string;
  /** Expected removal time. Must be at or after the deprecation time. */
  sunset?: Date | string;
  /** URI reference to the migration guide. Percent-encode non-ASCII characters. */
  link?: string;
}

/** Hono's append option keeps independent Link values intact. */
export interface HonoContextLike {
  header(name: string, value: string, options?: { append?: boolean }): void;
}

function dateValue(value: Date | string, field: "Deprecation" | "Sunset"): number {
  if (typeof value === "string") {
    const match = /^(\d{4}-\d{2}-\d{2})(?:T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d+)?)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d))?$/.exec(value);
    const day = match && new Date(match[1]);
    if (!day || !Number.isFinite(day.getTime()) || day.toISOString().slice(0, 10) !== match[1]) {
      throw new DeprecationDateParseError(value, field);
    }
  }
  const date = typeof value === "string" ? new Date(value) : value;
  if (!(date instanceof Date) || !Number.isFinite(date.getTime()) ||
      (field === "Sunset" && (date.getUTCFullYear() < 0 || date.getUTCFullYear() > 9999))) {
    throw new DeprecationDateParseError(String(value), field);
  }
  return Math.floor(date.getTime() / 1000);
}

function migrationLink(link: string): string {
  if (typeof link !== "string" || !link || /[^\x21-\x7e]|[<>"{}|\\^`]|%(?![0-9a-f]{2})/i.test(link)) {
    throw new TypeError("Invalid deprecation link");
  }
  // Allow relative references without rewriting them against the validation base.
  new URL(link, "https://example.invalid/");
  return `<${link}>; rel="deprecation"`;
}

/**
 * Validate the complete policy before writing any fields to the response.
 * @example setDeprecation(c, { deprecation: "2025-01-01", sunset: "2026-01-01", link: "/upgrade" })
 */
export function setDeprecation(c: HonoContextLike, opts: DeprecationOptions = {}): void {
  const { deprecation = true, sunset, link } = opts;
  const start = dateValue(deprecation === true ? new Date() : deprecation, "Deprecation");
  const end = sunset === undefined ? undefined : dateValue(sunset, "Sunset");
  if (end !== undefined && end < start) {
    throw new DeprecationDateParseError(String(sunset), "Sunset");
  }
  const guide = link === undefined ? undefined : migrationLink(link);
  c.header("Deprecation", "@" + start);
  if (end !== undefined) c.header("Sunset", new Date(end * 1000).toUTCString());
  if (guide !== undefined) c.header("Link", guide, { append: true });
}

/**
 * Read an RFC 9745 timestamp. Accept true and canonical GMT dates from older clients.
 * Returns null for an absent header or a legacy signal without a date.
 * @example getDeprecationDate(new Headers({ Deprecation: "@1688169599" }))
 */
export function getDeprecationDate(headers: Headers): Date | null {
  const raw = headers.get("Deprecation");
  if (raw === null || raw === "true") return null;
  if (/^@-?\d{1,15}$/.test(raw)) {
    const date = new Date(Number(raw.slice(1)) * 1000);
    if (Number.isFinite(date.getTime())) return date;
  } else if (raw.length === 29 && raw.endsWith(" GMT")) {
    const date = new Date(raw);
    if (date.toUTCString() === raw) return date;
  }
  throw new DeprecationDateParseError(raw, "Deprecation");
}

/**
 * Check for a signal, including a future deprecation. Use getDeprecationDate for timing.
 * @example isDeprecated(new Headers({ Deprecation: "@0" }))
 */
export function isDeprecated(headers: Headers): boolean {
  return headers.has("Deprecation");
}
