import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const registry = read('rules/package-preference-registry.md');

test('package choices retain their backend pack identity and shared UI policy', () => {
  assert.match(read('_packs/backend.yml'), /- rules\/package-preference-registry$/m);
  assert.match(registry, /^pack: "backend"$/m);
  for (const name of ['React 19', 'Vite', '@theme.tools/ui', 'TanStack Form']) {
    assert.ok(read('rules/frontend-stack.md').includes(name) && registry.includes(name), name);
  }
  assert.doesNotMatch(registry, /Angular|Spartan|afterNextRender|INSTALLED in/);
});

test('API, logging and payment selections match the current runtime', () => {
  for (const name of ['z.toJSONSchema', 'openAPIRouteHandler', '@sentry/cloudflare', 'Better Auth',
    'Stripe', 'Link', 'emdash.square_requested']) assert.ok(registry.includes(name), name);
  assert.doesNotMatch(registry, /openAPISpecs|zod-to-json-schema|Square for accept-money default/);
});

test('voice guidance identifies retired models and checks local voice rights', () => {
  const audio = registry.split('### Audio')[1].split('\n### ')[0];
  for (const term of ['VoiceKit', 'Piper', 'GPL-3.0', 'MODEL_CARD', '2026-11-20', '410 Gone']) {
    assert.ok(audio.includes(term), term);
  }
  assert.doesNotMatch(audio, /zero-cost|rhasspy\/piper|✅.*melotts/i);
});
