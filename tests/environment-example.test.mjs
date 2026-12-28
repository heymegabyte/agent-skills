import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parseEnv } from 'node:util';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const example = read('.env.example');
const checker = read('bin/check-required-keys.sh');
const names = (text) => [...text.matchAll(/^# ([A-Z][A-Z0-9_]*)=$/gm)].map((match) => match[1]);

function groups(text) {
  const sections = new Map();
  for (const part of text.split(/^## /m).slice(1)) {
    const title = part.split('\n')[0];
    assert.ok(!sections.has(title), 'Duplicate heading ' + title);
    sections.set(title, names(part));
  }
  return sections;
}

function verify(text) {
  for (const [index, line] of text.split(/\r?\n/).entries()) {
    if (!line) continue;
    assert.ok(line.startsWith('#'), 'Active line ' + (index + 1));
    if (/^#+\s*(?:export\s+)?[\w.-]+\s*=/.test(line))
      assert.ok(/^# [A-Z][A-Z0-9_]*=$/.test(line), 'Unsafe placeholder at line ' + (index + 1));
  }
  const sections = groups(text);
  const listed = names(text);
  assert.equal(new Set(listed).size, listed.length, 'Duplicate placeholder');
  for (const key of ['BASELINE', 'OBSERVABILITY', 'WARN_ONLY']) {
    const declaration = checker.match(new RegExp('^' + key + '=\\(([^)]*)\\)', 'm'));
    assert.ok(declaration, key);
    assert.deepEqual(sections.get(key), declaration[1].split(/\s+/), key);
  }
  const modes = [...checker.matchAll(/^\s*([a-z-]+|\*)\) EXTRA=\(([^)]*)\)/gm)];
  assert.equal(modes.length, 5);
  for (const [, name, entries] of modes) {
    const mode = name === '*' ? 'other' : name;
    const expected = entries.split(/\s+/).filter(Boolean);
    const actual = sections.get(mode);
    assert.ok(actual, mode);
    for (const key of expected) assert.ok(listed.includes(key), key);
    const shared = actual.length === 0 && expected.length > 0;
    if (shared) {
      assert.equal(mode, 'non-profit');
      assert.deepEqual(
        sections.get('saas').filter((key) => key.startsWith('STRIPE_')),
        expected,
      );
      assert.match(text, /^## non-profit\n# Reuse the three STRIPE_ settings from saas\.$/m);
    } else assert.deepEqual(actual, expected, mode);
  }
}

test('copying the environment reference cannot replace existing values', () => {
  verify(example);
  assert.equal(Object.keys(parseEnv(example)).length, 0);
});

test('reference groups match the static checker including every mode', () => {
  verify(example);
  assert.throws(() => verify(example.replace('# PIXABAY_API_KEY=', '')), /PIXABAY_API_KEY/);
  assert.throws(() => verify(example + '\n# GITHUB_TOKEN='), /Duplicate placeholder/);
});

test('product settings stay separate from internal subscriptions and runtime defaults', () => {
  assert.ok(/Claude and Codex subscription CLIs.*agy diagnostics only/.test(example));
  assert.ok(/bin\/with-subscription-cli\.sh/.test(example));
  assert.ok(/product-runtime Worker secrets/.test(example));
  assert.ok(/Amazon SES/.test(example));
  assert.ok(/Better Auth/.test(example));
  for (const key of ['VOICEKIT_API_KEY', 'VOICEKIT_AGENT_ID', 'CLOUDFLARE_API_TOKEN']) {
    assert.ok(names(example).includes(key), key);
  }
  assert.ok(!/ELEVENLABS_|Resend is primary|source \.env/.test(example));
});

test('reject populated or ambiguous commented assignments without exposing values', () => {
  for (const line of [
    '# KEY=PRIVATE_MARKER',
    '# export KEY=PRIVATE_MARKER',
    '# KEY = PRIVATE_MARKER',
    '#  key=PRIVATE_MARKER',
    'KEY=PRIVATE_MARKER',
    '# KEY= ',
  ]) {
    assert.throws(
      () => verify(example + '\n' + line),
      (error) =>
        error instanceof assert.AssertionError && !error.message.includes('PRIVATE_MARKER'),
    );
  }
});

test('optional account selectors and SDK names remain outside legacy requirements', () => {
  const optional = groups(example).get('Optional integration settings');
  const analytics = read('bin/provision-analytics.mjs');
  for (const key of [
    'GA4_ACCOUNT_ID',
    'GTM_ACCOUNT_ID',
    'SENTRY_ORG',
    'SENTRY_TEAM',
    'GA4_CURRENCY',
    'GA4_TIMEZONE',
  ]) {
    assert.ok(analytics.includes(key), key);
    assert.ok(optional.includes(key), key);
  }
  for (const key of ['FAL_KEY', 'AWS_SESSION_TOKEN']) assert.ok(optional.includes(key), key);
});
