/**
 * date.ts — Date formatting + comparison utilities for CF Workers + Node
 *
 * Zero external dependencies (no dayjs/moment). Workers-compatible.
 * Uses native `Intl` and `Date`.
 *
 * @module date
 */

// ---------------------------------------------------------------------------
// Error types
// ---------------------------------------------------------------------------

/**
 * Thrown when a date argument is not a valid Date or parseable string.
 *
 * @example
 *   throw new InvalidDateError('not-a-date');
 *   // Error: InvalidDateError: cannot parse "not-a-date" as a valid date
 */
export class InvalidDateError extends Error {
  constructor(input: unknown) {
    super(`InvalidDateError: cannot parse "${String(input)}" as a valid date`);
    this.name = "InvalidDateError";
  }
}

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface Duration {
  years?: number;
  months?: number;
  weeks?: number;
  days?: number;
  hours?: number;
  minutes?: number;
  seconds?: number;
  milliseconds?: number;
}

export interface FormatHumanOptions {
  /** Intl.DateTimeFormat options — merged with sensible defaults. */
  dateStyle?: "full" | "long" | "medium" | "short";
  timeStyle?: "full" | "long" | "medium" | "short";
  /** Explicit display zone, e.g. UTC. Defaults to the host zone. */
  timeZone?: string;
  /** Include time component (default: false). */
  includeTime?: boolean;
}

// ---------------------------------------------------------------------------
// isValidDate
// ---------------------------------------------------------------------------

/**
 * Returns `true` when `date` is a Date object whose time value is finite.
 *
 * @example
 *   isValidDate(new Date());          // true
 *   isValidDate(new Date("bad"));     // false
 *   isValidDate("2024-01-01");        // false — not a Date object
 */
export function isValidDate(date: unknown): date is Date {
  if (typeof date !== "object" || date === null) return false;
  try {
    return Number.isFinite(Date.prototype.getTime.call(date));
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// formatISO
// ---------------------------------------------------------------------------

/**
 * Format an ISO UTC timestamp with milliseconds. Extended years use six digits and a sign.
 *
 * @throws {InvalidDateError} for invalid Date instances.
 *
 * @example
 *   formatISO(new Date("2024-07-04T12:00:00.000Z"));
 *   // "2024-07-04T12:00:00.000Z"
 */
export function formatISO(date: Date): string {
  if (!isValidDate(date)) throw new InvalidDateError(date);
  return date.toISOString();
}

// ---------------------------------------------------------------------------
// formatHuman
// ---------------------------------------------------------------------------

/**
 * Format a Date as a human-readable localized string using `Intl.DateTimeFormat`.
 *
 * Uses the host locale fallback for unsupported locales. Malformed locales or zones throw RangeError.
 *
 * @throws {InvalidDateError} for invalid Date instances.
 *
 * @example
 *   formatHuman(new Date("2024-07-04"), "en-US", { timeZone: "UTC" });
 *   // "Jul 4, 2024"
 *
 *   formatHuman(new Date("2024-07-04T14:30:00Z"), "de-DE", { includeTime: true });
 *   // Locale and host zone determine the displayed date and time.
 */
export function formatHuman(
  date: Date,
  locale: string | string[] = "en-US",
  opts: FormatHumanOptions = {},
): string {
  if (!isValidDate(date)) throw new InvalidDateError(date);

  const intlOpts: Intl.DateTimeFormatOptions = { timeZone: opts.timeZone };
  // ECMA-402 disallows combining a style shortcut with an individual component.
  if (opts.dateStyle || (opts.includeTime && opts.timeStyle)) {
    intlOpts.dateStyle = opts.dateStyle ?? "medium";
    if (opts.includeTime) intlOpts.timeStyle = opts.timeStyle ?? "short";
  } else {
    intlOpts.year = "numeric";
    intlOpts.month = "short";
    intlOpts.day = "numeric";
    if (opts.includeTime) {
      intlOpts.hour = "2-digit";
      intlOpts.minute = "2-digit";
    }
  }

  return new Intl.DateTimeFormat(locale, intlOpts).format(date);
}

// ---------------------------------------------------------------------------
// relative
// ---------------------------------------------------------------------------

const SECOND = 1_000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const WEEK = 7 * DAY;
const MONTH = 30 * DAY;
const YEAR = 365 * DAY;

/**
 * Return a human-readable relative time string ("3 hours ago", "in 2 days").
 *
 * Uses `Intl.RelativeTimeFormat` when available; falls back to simple English
 * strings for Workers runtimes that may not support it yet.
 *
 * @throws {InvalidDateError} if either argument is an invalid Date.
 *
 * @example
 *   const past = new Date(Date.now() - 3 * 60 * 60 * 1000);
 *   relative(past, new Date());  // "3 hours ago"
 *
 *   const future = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);
 *   relative(future, new Date()); // "in 2 days"
 */
export function relative(date: Date, now: Date = new Date()): string {
  if (!isValidDate(date)) throw new InvalidDateError(date);
  if (!isValidDate(now)) throw new InvalidDateError(now);

  const diffMs = date.getTime() - now.getTime();
  const abs = Math.abs(diffMs);

  // Promote rounded whole-unit boundaries. Weeks, months and years are
  // elapsed-time approximations, so their cutoffs stay at 30 and 365 days.
  let unit: Intl.RelativeTimeFormatUnit;
  let size: number;
  if (Math.round(abs / SECOND) < 60) {
    unit = "second";
    size = SECOND;
  } else if (Math.round(abs / MINUTE) < 60) {
    unit = "minute";
    size = MINUTE;
  } else if (Math.round(abs / HOUR) < 24) {
    unit = "hour";
    size = HOUR;
  } else if (Math.round(abs / DAY) < 7) {
    unit = "day";
    size = DAY;
  } else if (abs < MONTH) {
    unit = "week";
    size = WEEK;
  } else if (abs < YEAR) {
    unit = "month";
    size = MONTH;
  } else {
    unit = "year";
    size = YEAR;
  }

  const value = Math.sign(diffMs) * Math.round(abs / size);
  if (value === 0) return "now";
  if (typeof Intl !== "undefined" && typeof Intl.RelativeTimeFormat === "function") {
    return new Intl.RelativeTimeFormat("en", { numeric: "auto" }).format(value, unit);
  }

  // Fallback: simple English
  const n = Math.abs(value);
  const label = n === 1 ? unit : `${unit}s`;
  return value < 0 ? `${n} ${label} ago` : `in ${n} ${label}`;
}

// ---------------------------------------------------------------------------
// addDuration
// ---------------------------------------------------------------------------

/**
 * Return a new Date with the given duration added.
 * The original date is never mutated.
 *
 * Month arithmetic uses calendar months (Jan+1 = Feb); day overflow is
 * handled natively by `Date` (e.g. Jan 31 + 1 month = Mar 2 or Mar 3).
 *
 * @throws {InvalidDateError} if `date` is invalid.
 * @throws {TypeError} if `duration` contains non-finite values.
 * @throws {InvalidDateError} if the result exceeds the Date range.
 *
 * @example
 *   addDuration(new Date("2024-01-01"), { days: 7, hours: 3 });
 *   // 2024-01-08T03:00:00.000Z  (UTC)
 *
 *   addDuration(new Date("2024-01-31"), { months: 1 });
 *   // 2024-03-02T00:00:00.000Z  (day overflow handled by Date)
 */
export function addDuration(date: Date, duration: Duration): Date {
  if (!isValidDate(date)) throw new InvalidDateError(date);

  // Validate all values are finite numbers
  for (const [key, val] of Object.entries(duration)) {
    if (val !== undefined && !Number.isFinite(val)) {
      throw new TypeError(`addDuration: duration.${key} must be a finite number`);
    }
  }

  const d = new Date(date.getTime());

  if (duration.years) d.setUTCFullYear(d.getUTCFullYear() + duration.years);
  if (duration.months) d.setUTCMonth(d.getUTCMonth() + duration.months);
  if (duration.weeks) d.setUTCDate(d.getUTCDate() + duration.weeks * 7);
  if (duration.days) d.setUTCDate(d.getUTCDate() + duration.days);
  if (duration.hours) d.setUTCHours(d.getUTCHours() + duration.hours);
  if (duration.minutes) d.setUTCMinutes(d.getUTCMinutes() + duration.minutes);
  if (duration.seconds) d.setUTCSeconds(d.getUTCSeconds() + duration.seconds);
  if (duration.milliseconds) d.setUTCMilliseconds(d.getUTCMilliseconds() + duration.milliseconds);

  if (!isValidDate(d)) throw new InvalidDateError(d);
  return d;
}

// ---------------------------------------------------------------------------
// parseFlexible
// ---------------------------------------------------------------------------

// Validate the written calendar day before applying an offset. setUTCFullYear
// avoids Date.UTC's special mapping of years 0 through 99 into the 1900s.
function calendarDay(year: number, month: number, day: number, input: string): Date {
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    throw new InvalidDateError(input);
  }
  return date;
}

const ISO = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d+))?)?(Z|[+-]\d{2}:?\d{2})?)?$/i;
const US = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/;
const MAIL = /^([a-z]{3}),[ \t]+(\d{1,2})[ \t]+([a-z]{3})[ \t]+(\d{4})[ \t]+(\d{2}):(\d{2}):(\d{2})[ \t]+([+-]\d{4}|UTC|GMT)$/i;
const MONTHS = "jan feb mar apr may jun jul aug sep oct nov dec".split(" ");
const WEEKDAYS = "sun mon tue wed thu fri sat".split(" ");

function offsetMinutes(zone: string, input: string): number {
  if (zone[0] !== "+" && zone[0] !== "-") return 0;
  const hours = Number(zone.slice(1, 3));
  const minutes = Number(zone.slice(-2));
  if (hours > 23 || minutes > 59) throw new InvalidDateError(input);
  return (zone[0] === "-" ? -1 : 1) * (hours * 60 + minutes);
}

/**
 * Parse ISO calendar dates and US dates at UTC midnight. ISO date-times
 * without an offset use the host's local time and native DST disambiguation.
 * Truncate fractional seconds to milliseconds. Accept the weekday-prefixed
 * email format with numeric offset, GMT or UTC. Leap seconds are unsupported.
 *
 * @throws {InvalidDateError} for invalid or unsupported dates.
 *
 * @example
 *   parseFlexible("2024-07-04").toISOString(); // "2024-07-04T00:00:00.000Z"
 *   parseFlexible("07/04/2024").toISOString(); // "2024-07-04T00:00:00.000Z"
 *   parseFlexible("Thu, 04 Jul 2024 00:00:00 +0000").toISOString(); // "2024-07-04T00:00:00.000Z"
 */
export function parseFlexible(input: string): Date {
  if (typeof input !== "string") throw new InvalidDateError(input);
  const text = input.trim();
  const iso = ISO.exec(text);
  if (iso) {
    const [, year, month, day, hour, minute, second = "00", fraction = "", zone] = iso;
    const date = calendarDay(+year, +month, +day, input);
    if (hour === undefined) return date;
    if (+hour > 24 || +minute > 59 || +second > 59 ||
        (+hour === 24 && (+minute !== 0 || +second !== 0 || /[1-9]/.test(fraction)))) {
      throw new InvalidDateError(input);
    }
    const ms = fraction.slice(0, 3).padEnd(3, "0");
    if (!zone) {
      // Use the standard ECMAScript local form, including for years 0000–0099.
      return new Date(`${year}-${month}-${day}T${hour}:${minute}:${second}.${ms}`);
    }
    date.setUTCHours(+hour, +minute - offsetMinutes(zone, input), +second, +ms);
    return date;
  }

  const us = US.exec(text);
  if (us) return calendarDay(+us[3], +us[1], +us[2], input);

  const mail = MAIL.exec(text);
  if (mail) {
    const [, weekday, day, month, year, hour, minute, second, zone] = mail;
    const date = calendarDay(+year, MONTHS.indexOf(month.toLowerCase()) + 1, +day, input);
    if (+year < 1900 || weekday.toLowerCase() !== WEEKDAYS[date.getUTCDay()] ||
        +hour > 23 || +minute > 59 || +second > 59) throw new InvalidDateError(input);
    date.setUTCHours(+hour, +minute - offsetMinutes(zone, input), +second);
    return date;
  }
  throw new InvalidDateError(input);
}
