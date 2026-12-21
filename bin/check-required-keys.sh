#!/usr/bin/env bash
# check-required-keys.sh — API Key Gate helper
# Usage: check-required-keys.sh <mode>
# Modes: saas | portfolio | local-business | non-profit | other
# Output: JSON {ok, mode, missing[], present[], hint}
# Logs:   ~/.claude/debug/api-key-gate.log
#
# Node 24. Checks presence only. For CLI status use provider-capability.sh.
set -uo pipefail
MODE="${1-other}"
if (($# > 1)); then
  printf '%s\n' 'Expected at most one mode' >&2
  exit 2
fi

BASELINE=(CLOUDFLARE_API_TOKEN CLOUDFLARE_ACCOUNT_ID DEEPSEEK_API_KEY GITHUB_TOKEN RESEND_API_KEY IDEOGRAM_API_KEY)
OBSERVABILITY=(SENTRY_DSN SENTRY_AUTH_TOKEN POSTHOG_API_KEY POSTHOG_HOST GTM_CONTAINER_ID)
# Inherited billing overrides warn by name. They never satisfy a mode requirement.
# See rules/agent-provider-policy.md for the subscription launcher.
WARN_ONLY=(ANTHROPIC_API_KEY OPENAI_API_KEY ANTHROPIC_AUTH_TOKEN CODEX_API_KEY)

case "$MODE" in
  saas) EXTRA=(CLERK_SECRET_KEY CLERK_PUBLISHABLE_KEY STRIPE_SECRET_KEY STRIPE_PUBLISHABLE_KEY STRIPE_WEBHOOK_SECRET INNGEST_EVENT_KEY INNGEST_SIGNING_KEY NEON_DATABASE_URL) ;;
  portfolio) EXTRA=(PEXELS_API_KEY PIXABAY_API_KEY) ;;
  local-business) EXTRA=(GOOGLE_MAPS_API_KEY GOOGLE_PLACES_API_KEY) ;;
  non-profit) EXTRA=(STRIPE_SECRET_KEY STRIPE_PUBLISHABLE_KEY STRIPE_WEBHOOK_SECRET) ;;
  other) EXTRA=() ;;
  *)
    printf '%s\n' 'Unknown key presence mode' >&2
    exit 2
    ;;
esac

REQUIRED=("${BASELINE[@]}" "${OBSERVABILITY[@]}" ${EXTRA[@]+"${EXTRA[@]}"})

exec node --input-type=module - "$MODE" "${REQUIRED[@]}" -- "${WARN_ONLY[@]}" <<'JS'
import { spawnSync } from 'node:child_process';
import { closeSync, constants, fchmodSync, fstatSync, lstatSync, mkdirSync, openSync, readFileSync, writeFileSync } from 'node:fs';
import { hostname } from 'node:os';
import { isAbsolute, join } from 'node:path';
import { parseEnv } from 'node:util';

const [mode, ...keys] = process.argv.slice(2);
const divider = keys.indexOf('--');
const required = keys.slice(0, divider);
const warnings = keys.slice(divider + 1);
const home = process.env.HOME;
const usable = value => Boolean(value?.trim()) && !value.includes('\0');
const store = home && isAbsolute(home)
  ? join(home, '.local/share/chezmoi/home/.chezmoitemplates/secrets-' + hostname().split('.')[0])
  : null;

function readRegular(path) {
  let fd;
  try {
    fd = openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
    const stat = fstatSync(fd);
    if (!stat.isFile() || stat.size > 1024 * 1024) return '';
    return readFileSync(fd, 'utf8');
  } catch {
    return '';
  } finally {
    if (fd !== undefined) closeSync(fd);
  }
}

// Accept literal assignments. Never source hook commands or expand shell syntax.
function literals(path) {
  const source = readRegular(path);
  const data = new Set();
  const lines = source.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const match = lines[i].match(/^\s*(?:export\s+)?([A-Za-z_]\w*)\s*=\s*(.*)$/);
    if (!match) continue;
    const [, key, raw] = match;
    data.delete(key);
    const quote = raw[0];
    let value = raw;
    if (quote === '"' || quote === "'" || quote === '\x60') {
      const chunks = [raw];
      let closed = false;
      for (;;) {
        const chunk = chunks[chunks.length - 1];
        let j = chunks.length === 1 ? 1 : 0;
        while (j < chunk.length && chunk[j] !== quote) {
          j += chunk[j] === '\\' ? 2 : 1;
        }
        if (j < chunk.length) {
          closed = /^\s*(?:#.*)?$/.test(chunk.slice(j + 1));
          break;
        }
        if (i + 1 === lines.length) break;
        chunks.push(lines[++i]);
      }
      value = chunks.join('\n');
      if (!closed || quote === '\x60') continue;
    } else if (/[;&|<>]/.test(raw.split('#')[0])) continue;
    if (!required.includes(key)) continue;
    const parsed = parseEnv(key + '=' + value)[key];
    if (usable(parsed) && !/[\x60]|\$(?:[({]|[A-Za-z_])/.test(parsed)) data.add(key);
  }
  return data;
}

for (const key of warnings) {
  if (usable(process.env[key])) {
    console.error('WARN: ' + key + ' is set in the development shell and may override subscription authentication.');
  }
}
const sources = [process.env.CLAUDE_ENV_FILE, '.env.local', '.dev.vars'].filter(Boolean).map(literals);
const childEnv = { ...process.env };
for (const key of [...warnings, ...required, 'CLOUDFLARE_API_KEY', 'CLOUDFLARE_EMAIL', 'CF_API_KEY', 'CF_EMAIL']) delete childEnv[key];

function origin(key) {
  if (usable(process.env[key]) || sources.some(source => source.has(key))) return 'env';
  if (store) {
    const template = readRegular(join(store, key));
    if (usable(template) && !template.includes('{{')) return 'chezmoi';
  }
  const result = spawnSync('get-secret', [key], {
    env: childEnv, cwd: store ? home : '/', stdio: ['ignore', 'pipe', 'ignore'],
    encoding: 'utf8', maxBuffer: 65536, timeout: 2500, killSignal: 'SIGKILL',
  });
  if (!result.error && result.status === 0 && usable(result.stdout)) return 'get-secret';
  return null;
}

const present = [];
const missing = [];
for (const key of required) {
  const source = origin(key);
  if (source) present.push(key + ':' + source);
  else missing.push(key);
}
const ok = missing.length === 0;
const hint = ok ? null : 'Configure missing names through the approved secret store or ignored local settings.';
console.log(JSON.stringify({ ok, mode, missing, present, hint }));
process.exitCode = ok ? 0 : 1;

function audit() {
  if (!store) return;
  let directory = home;
  for (const part of ['.claude', 'debug']) {
    directory = join(directory, part);
    if (!lstatSync(directory, { throwIfNoEntry: false })) mkdirSync(directory, { mode: 0o700 });
    if (!lstatSync(directory).isDirectory()) throw Error();
  }
  const fd = openSync(join(directory, 'api-key-gate.log'),
    constants.O_APPEND | constants.O_WRONLY | constants.O_CREAT | constants.O_NOFOLLOW | constants.O_NONBLOCK, 0o600);
  try {
    const stat = fstatSync(fd);
    if (!stat.isFile() || stat.nlink !== 1 || stat.uid !== process.getuid()) throw Error();
    fchmodSync(fd, 0o600);
    const entry = { ts: new Date().toISOString(), mode, ok, missing_count: missing.length };
    writeFileSync(fd, JSON.stringify(entry) + '\n');
  } finally {
    closeSync(fd);
  }
}
try { audit(); } catch { console.error('WARN: key presence audit log unavailable'); }
JS
