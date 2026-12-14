import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parseEnv } from 'node:util';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const example = read('.env.example');
const checker = read('bin/check-required-keys.sh');
const names = text => [...text.matchAll(/^# ([A-Z][A-Z0-9_]*)=$/gm)].map(match => match[1]);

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
      assert.deepEqual(sections.get('saas').filter(key => key.startsWith('STRIPE_')), expected);
      assert.match(text, /^## non-profit\n# Reuse the three STRIPE_ settings from saas\.$/m);
    } else assert.deepEqual(actual, expected, mode);
  }
}

test('copying the environment reference cannot replace existing values', () => {
  assert.deepEqual(parseEnv(example), {});
  assert.ok(example.split('\n').every(line => !line || line.startsWith('#')));
  assert.doesNotMatch(example, /^# [A-Z][A-Z0-9_]*=.+$/m);
});

test('reference groups match the static checker including every mode', () => {
  verify(example);
  assert.throws(() => verify(example.replace('# PIXABAY_API_KEY=', '')), /PIXABAY_API_KEY/);
  assert.throws(() => verify(example + '\n# GITHUB_TOKEN='), /Duplicate placeholder/);
});

test('product settings stay separate from internal subscriptions and runtime defaults', () => {
  assert.match(example, /Claude and Codex subscription CLIs.*agy diagnostics only/);
  assert.match(example, /bin\/with-subscription-cli\.sh/);
  assert.match(example, /product-runtime Worker secrets/);
  assert.match(example, /Amazon SES/);
  assert.match(example, /Better Auth/);
  for (const key of ['VOICEKIT_API_KEY', 'VOICEKIT_AGENT_ID', 'CLOUDFLARE_API_TOKEN']) {
    assert.ok(names(example).includes(key), key);
  }
  assert.doesNotMatch(example, /ELEVENLABS_|Resend is primary|source \.env/);
});
