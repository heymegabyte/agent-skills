export const SENSITIVE_KEY_RE =
  /(?:^|[._-])(token|session[_-]?id|authorization|api[_-]?key|secret|password|passwd|access[_-]?token|refresh[_-]?token|bearer|cookie|private[_-]?key|ssn|credit[_-]?card)(?:$|[._-])|(?:apiKey|clientSecret|webhookSecret|signingSecret|apiSecret|authToken|accessToken|refreshToken|sessionToken|approvalToken|privateKey|userPassword|authCookie)$/i;

const EMAIL_RE = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;
const BEARER_RE = /\b(?:Bearer|Basic)\s+[A-Za-z0-9._~+/=-]{8,}\b/gi;
const API_KEY_RE =
  /\b(?:sk-ant-[A-Za-z0-9_-]{8,}|sk-proj-[A-Za-z0-9_-]{8,}|sk-lf-[A-Za-z0-9_-]{6,}|pk-lf-[A-Za-z0-9_-]{6,}|phc_[A-Za-z0-9_-]{8,}|sk_live_[A-Za-z0-9_-]{8,}|sk_test_[A-Za-z0-9_-]{8,}|whsec_[A-Za-z0-9_-]{8,}|ghp_[A-Za-z0-9_-]{12,}|github_pat_[A-Za-z0-9_-]{12,}|AKIA[0-9A-Z]{16}|sk-[A-Za-z0-9_-]{16,})\b/g;
const JWT_RE = /\beyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g;
const QUERY_SECRET_RE =
  /([?&](?:api[_-]?key|access[_-]?token|token|secret|password|sig)=)[^&#\s]+/gi;

export function scrubCredentialText(input: string): string {
  return input
    .replace(API_KEY_RE, '[REDACTED_KEY]')
    .replace(JWT_RE, '[REDACTED_JWT]')
    .replace(QUERY_SECRET_RE, '$1[REDACTED]')
    .replace(
      /(\b(?:password|passwd|secret|api[_-]?key|access[_-]?token|token)\s*=\s*)[^&#\s,;]+/gi,
      '$1[REDACTED]',
    );
}

export function scrubTelemetryText(input: string): string {
  return scrubCredentialText(input.replace(BEARER_RE, 'Bearer [REDACTED]')).replace(EMAIL_RE, '[REDACTED_EMAIL]');
}

export function scrubTelemetryPayload(
  value: unknown,
  depth = 0,
  ancestors = new WeakSet<object>(),
): unknown {
  if (depth > 8) return '[TRUNCATED_DEPTH]';
  if (typeof value === 'string') return scrubTelemetryText(value);
  if (
    value === null ||
    value === undefined ||
    typeof value === 'number' ||
    typeof value === 'boolean'
  ) {
    return value;
  }
  if (typeof value === 'object') {
    if (ancestors.has(value)) return '[CIRCULAR]';
    ancestors.add(value);
    try {
      if (Array.isArray(value)) {
        return value.slice(0, 64).map((item) => scrubTelemetryPayload(item, depth + 1, ancestors));
      }
      const out: Record<string, unknown> = Object.create(null);
      for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
        out[scrubTelemetryText(k)] = SENSITIVE_KEY_RE.test(k)
          ? '[REDACTED]'
          : scrubTelemetryPayload(v, depth + 1, ancestors);
      }
      return out;
    } finally {
      ancestors.delete(value);
    }
  }
  return '[UNSUPPORTED]';
}
