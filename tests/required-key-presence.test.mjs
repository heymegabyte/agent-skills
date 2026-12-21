import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir, hostname } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../bin/check-required-keys.sh', import.meta.url));
const base =
  'CLOUDFLARE_API_TOKEN CLOUDFLARE_ACCOUNT_ID DEEPSEEK_API_KEY GITHUB_TOKEN RESEND_API_KEY IDEOGRAM_API_KEY SENTRY_DSN SENTRY_AUTH_TOKEN POSTHOG_API_KEY POSTHOG_HOST GTM_CONTAINER_ID'.split(
    ' ',
  );
const stripe = ['STRIPE_SECRET_KEY', 'STRIPE_PUBLISHABLE_KEY', 'STRIPE_WEBHOOK_SECRET'];
const modes = {
  other: [],
  portfolio: ['PEXELS_API_KEY', 'PIXABAY_API_KEY'],
  'local-business': ['GOOGLE_MAPS_API_KEY', 'GOOGLE_PLACES_API_KEY'],
  'non-profit': stripe,
  saas: [
    'CLERK_SECRET_KEY',
    'CLERK_PUBLISHABLE_KEY',
    ...stripe,
    'INNGEST_EVENT_KEY',
    'INNGEST_SIGNING_KEY',
    'NEON_DATABASE_URL',
  ],
};
const values = (names) => Object.fromEntries(names.map((k) => [k, 'PRIVATE_MARKER']));
function fixture(t) {
  const home = mkdtempSync(join(tmpdir(), 'key check '));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const cwd = join(home, 'project');
  const tools = join(home, 'tools');
  mkdirSync(cwd);
  mkdirSync(tools);
  symlinkSync(process.execPath, join(tools, 'node'));
  const log = join(home, '.claude/debug/api-key-gate.log');
  const store = join(
    home,
    '.local/share/chezmoi/home/.chezmoitemplates/secrets-' + hostname().split('.')[0],
  );
  const put = (path, data) => {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, data, { mode: 0o700 });
    return path;
  };
  const run = (args = [], env = {}) => {
    const r = spawnSync('/bin/bash', [script, ...args], {
      cwd,
      encoding: 'utf8',
      timeout: 12000,
      env: { HOME: home, PATH: tools + ':/usr/bin:/bin', ...env },
    });
    assert.ifError(r.error);
    assert.doesNotMatch(r.stdout + r.stderr, /PRIVATE_MARKER/);
    return r;
  };
  return { run, cwd, home, put, tools, store, log };
}
test('all modes enforce exact requirements without a CLI login', (t) => {
  const { run, log } = fixture(t);
  for (const [mode, extra] of Object.entries(modes)) {
    const names = [...base, ...extra];
    const missing = run([mode]);
    assert.equal(missing.status, 1);
    assert.deepEqual(JSON.parse(missing.stdout).missing, names);
    const ok = run([mode], values(names));
    assert.equal(ok.status, 0, ok.stderr);
    assert.deepEqual(JSON.parse(ok.stdout), {
      ok: true,
      mode,
      missing: [],
      present: names.map((k) => k + ':env'),
      hint: null,
    });
  }
  const lines = readFileSync(log, 'utf8')
    .trim()
    .split('\n')
    .map((row) => JSON.parse(row));
  assert.equal(lines.length, 10);
  for (const row of lines)
    assert.deepEqual(Object.keys(row).sort(), ['missing_count', 'mode', 'ok', 'ts']);
  assert.equal(statSync(log).mode & 0o777, 0o600);
});
test('local settings cannot execute, override shell warnings or import another project', (t) => {
  const { run, cwd, home, put } = fixture(t);
  put(
    join(home, 'emdash-projects/worktrees/rare-chefs-film-8op/.env.local'),
    'GITHUB_TOKEN=PRIVATE_MARKER',
  );
  const hook = put(join(home, 'hook'), 'export SENTRY_DSN="PRIVATE_MARKER"\nprintf bad > ran\n');
  put(
    join(cwd, '.env.local'),
    'OPENAI_API_KEY=PRIVATE_MARKER\nGTM_CONTAINER_ID="PRIVATE_MARKER # included"\nCLOUDFLARE_API_TOKEN=\n',
  );
  put(
    join(cwd, '.dev.vars'),
    'RESEND_API_KEY=$(printf PRIVATE_MARKER)\nPOSTHOG_HOST=${UNSET}\nDEEPSEEK_API_KEY=PRIVATE_MARKER\n',
  );
  const result = run([], { CLAUDE_ENV_FILE: hook, CLOUDFLARE_API_TOKEN: 'PRIVATE_MARKER' });
  assert.equal(existsSync(join(cwd, 'ran')), false);
  assert.doesNotMatch(result.stderr, /OPENAI_API_KEY/);
  const report = JSON.parse(result.stdout);
  assert.deepEqual(
    report.present.map((s) => s.split(':')[0]),
    ['CLOUDFLARE_API_TOKEN', 'DEEPSEEK_API_KEY', 'SENTRY_DSN', 'GTM_CONTAINER_ID'],
  );
  assert.doesNotMatch(report.hint, /paste/i);
});
test('broker and template fallbacks require usable output and preserve isolation', (t) => {
  const { run, put, tools, cwd, store } = fixture(t);
  put(join(store, 'GITHUB_TOKEN'), ' \n');
  put(join(store, 'GTM_CONTAINER_ID'), 'PRIVATE_MARKER');
  put(join(cwd, '.dev.vars'), 'IGNORE_ME=PRIVATE_MARKER');
  put(
    join(tools, 'get-secret'),
    '#!/bin/sh\n[ -z "$IGNORE_ME$OPENAI_API_KEY" ] || exit 9\ncase "$1" in SENTRY_DSN) printf PRIVATE_MARKER;; POSTHOG_HOST) printf PRIVATE_MARKER; exit 1;; *) printf " ";; esac\n',
  );
  const result = run([], { OPENAI_API_KEY: 'PRIVATE_MARKER' });
  assert.deepEqual(JSON.parse(result.stdout).present, [
    'SENTRY_DSN:get-secret',
    'GTM_CONTAINER_ID:chezmoi',
  ]);
});
test('inherited billing overrides warn by name only and never gate', (t) => {
  const { run } = fixture(t);
  const overrides = [
    'OPENAI_API_KEY',
    'ANTHROPIC_API_KEY',
    'ANTHROPIC_AUTH_TOKEN',
    'CODEX_API_KEY',
  ];
  const result = run([], values([...base, ...overrides]));
  assert.equal(result.status, 0);
  for (const key of overrides) assert.match(result.stderr, new RegExp(key));
  assert.equal(JSON.parse(result.stdout).present.length, base.length);
});
test('invalid modes fail before lookups and log symlinks stay untouched', (t) => {
  const { run, home, put, tools, log } = fixture(t);
  const marker = join(home, 'probe');
  put(join(tools, 'get-secret'), '#!/bin/sh\nprintf bad > "$HOME/probe"\n');
  for (const args of [['saas-typo'], ['other', 'extra'], ['x"PRIVATE_MARKER']])
    assert.equal(run(args).status, 2);
  assert.equal(existsSync(marker), false);
  const target = put(join(home, 'target'), 'unchanged');
  mkdirSync(dirname(log), { recursive: true });
  symlinkSync(target, log);
  assert.equal(run([], values(base)).status, 0);
  assert.equal(readFileSync(target, 'utf8'), 'unchanged');
});

test('multiline bodies, repeated keys, links and unresolved placeholders cannot supply names', (t) => {
  const { run, put, home, cwd, store } = fixture(t);
  const outside = put(join(home, 'outside.env'), 'CLOUDFLARE_API_TOKEN=PRIVATE_MARKER');
  symlinkSync(outside, join(cwd, '.dev.vars'));
  put(join(store, 'GITHUB_TOKEN'), '{{ missing }}');
  put(
    join(cwd, '.env.local'),
    [
      'OTHER="',
      'SENTRY_AUTH_TOKEN=PRIVATE_MARKER',
      '"',
      'POSTHOG_HOST=PRIVATE_MARKER',
      'POSTHOG_HOST=',
      'SENTRY_DSN=\u0060printf PRIVATE_MARKER\u0060',
      'IDEOGRAM_API_KEY="first',
      'second"',
      'GTM_CONTAINER_ID=$UNRESOLVED',
      'POSTHOG_API_KEY="unfinished',
      'RESEND_API_KEY=PRIVATE_MARKER',
    ].join('\n'),
  );
  assert.deepEqual(JSON.parse(run().stdout).present, ['IDEOGRAM_API_KEY:env']);
});

test('linked diagnostic directories cannot redirect audit writes', (t) => {
  const { run, home } = fixture(t);
  symlinkSync(home, join(home, '.claude'));
  const result = run([], values(base));
  assert.equal(result.status, 0);
  assert.match(result.stderr, /log unavailable/);
  assert.equal(existsSync(join(home, 'debug')), false);
});

test('the old Cloudflare pair cannot satisfy the baseline or reach the broker', (t) => {
  const { run, put, tools, home } = fixture(t);
  put(
    join(tools, 'get-secret'),
    '#!/bin/sh\n[ -z "$CLOUDFLARE_API_KEY$CLOUDFLARE_EMAIL$CF_API_KEY" ] || touch "$HOME/leak"\nexit 1\n',
  );
  const env = values([...base, 'CLOUDFLARE_API_KEY', 'CLOUDFLARE_EMAIL', 'CF_API_KEY']);
  delete env.CLOUDFLARE_API_TOKEN;
  const result = run([], env);
  assert.equal(result.status, 1);
  assert.deepEqual(JSON.parse(result.stdout).missing, ['CLOUDFLARE_API_TOKEN']);
  assert.equal(existsSync(join(home, 'leak')), false);
});
