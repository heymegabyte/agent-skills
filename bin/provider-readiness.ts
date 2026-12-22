import type { ExecutionProvider, ProviderPreflight } from './swarm-execution-kernel.ts';

type Observation = { status: number; retryAfter?: string };

// RFC 9110 sections 5.6.7 and 10.2.3. Date.parse alone accepts unrelated syntax.
function retryDeadline(header: string | undefined, observedAt: number): number | undefined {
  if (typeof header !== 'string') return;
  if (/[^\t\x20-\x7e]/.test(header)) return;
  const value = header.trim();
  if (/^\d+$/.test(value)) {
    const until = observedAt + Number(value) * 1000;
    return Number.isSafeInteger(until) && until > observedAt && until <= 8.64e15 ? until : undefined;
  }

  let canonical = value;
  const obsolete = /^(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday), (\d{2})-([A-Z][a-z]{2})-(\d{2}) (\d{2}:\d{2}:\d{2}) GMT$/.exec(value);
  const ascii = /^([A-Z][a-z]{2}) ([A-Z][a-z]{2}) ( [1-9]|\d{2}) (\d{2}:\d{2}:\d{2}) (\d{4})$/.exec(value);
  if (obsolete) {
    const [, weekday, day, month, shortYear, time] = obsolete;
    const limit = new Date(observedAt);
    limit.setUTCFullYear(limit.getUTCFullYear() + 50);
    let year = Math.floor(limit.getUTCFullYear() / 100) * 100 + Number(shortYear);
    if (Date.parse(`${day} ${month} ${year} ${time} GMT`) > limit.getTime()) year -= 100;
    canonical = `${weekday.slice(0, 3)}, ${day} ${month} ${year} ${time} GMT`;
  } else if (ascii) {
    const [, weekday, month, day, time, year] = ascii;
    canonical = `${weekday}, ${day.replace(' ', '0')} ${month} ${year} ${time} GMT`;
  } else if (!/^[A-Z][a-z]{2}, \d{2} [A-Z][a-z]{2} \d{4} \d{2}:\d{2}:\d{2} GMT$/.test(value)) {
    return;
  }
  const until = Date.parse(canonical);
  // Reject impossible dates, rollover times and mismatched weekdays.
  return until > observedAt && new Date(until).toUTCString() === canonical ? until : undefined;
}

/** Share a probe per provider but never give callers a reference to the stored receipt. */
export function createProviderReadiness(
  probes: Partial<Record<ExecutionProvider, () => Promise<Observation>>>,
  now = Date.now,
): (provider: ExecutionProvider) => Promise<ProviderPreflight> {
  const pending = new Map<ExecutionProvider, Promise<ProviderPreflight>>();
  const cooldowns = new Map<ExecutionProvider, { until: number; result: ProviderPreflight }>();
  return async (provider) => {
    const probe = probes[provider];
    if (!probe) return { ok: true };
    const cached = cooldowns.get(provider);
    if (cached && cached.until > now()) return { ...cached.result };
    cooldowns.delete(provider);
    const existing = pending.get(provider);
    if (existing) return { ...await existing };

    const current = Promise.resolve().then(probe).then(({ status, retryAfter }): ProviderPreflight => {
      if (!Number.isInteger(status) || status < 100 || status > 599) {
        return { ok: false, reason: 'Provider readiness returned an invalid HTTP status' };
      }
      if (status >= 200 && status < 300) return { ok: true };
      const result: ProviderPreflight = { ok: false, reason: `Provider readiness returned HTTP ${status}` };
      if (status === 429) result.throttled = true;
      if (status === 429 || status === 503) {
        const until = retryDeadline(retryAfter, now());
        if (until !== undefined) {
          result.retryAt = new Date(until).toISOString();
          cooldowns.set(provider, { until, result });
        }
      }
      return result;
    });
    pending.set(provider, current);
    try {
      return { ...await current };
    } finally {
      pending.delete(provider);
    }
  };
}
