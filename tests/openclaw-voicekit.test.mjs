import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const root = new URL('../control-plane/openclaw-voicekit/', import.meta.url);
const read = name => JSON.parse(readFileSync(new URL(name, root), 'utf8'));
const manifest = read('openclaw.plugin.json');
const pkg = read('package.json');
const { default: plugin } = await import(new URL(pkg.openclaw.extensions[0], root));

test('VoiceKit discovery advertises configuration and independent previews only', () => {
  assert.equal(manifest.id, 'voicekit');
  assert.match(manifest.description, /preview/i);
  assert.equal(manifest.activation.onStartup, false);
  assert.equal(manifest.enabledByDefault, undefined);
  assert.equal(manifest.contracts, undefined);
  assert.equal(manifest.setup, undefined);
  assert.equal(manifest.providers, undefined);
});

test('the runtime and manifest agree on strict fleet configuration and planning defaults', () => {
  assert.equal(manifest.configSchema.additionalProperties, false);
  assert.deepEqual(plugin.configSchema, manifest.configSchema);
  for (const key of ['id', 'name', 'description']) assert.equal(plugin[key], manifest[key]);
  const defaults = Object.entries(manifest.configSchema.properties).map(([key, value]) => [key, value.default]);
  assert.deepEqual(Object.fromEntries(defaults), {
    apiBaseUrl: 'https://api.voicekit.ai/v1',
    creditsTierUsd: 17000,
    defaultVoiceHostA: 'voicekit-sage',
    defaultVoiceHostB: 'voicekit-river',
    fallbackChain: ['voicekit', 'melotts-workers-ai', 'piper-local'],
  });
});

test('offline registration never accesses a provider API, even if the SDK would reject it', () => {
  const reads = [];
  const api = new Proxy({}, { get(_target, key) {
    reads.push(key);
    return () => { throw new Error('unsupported registration'); };
  } });
  plugin.register(api);
  assert.deepEqual(reads, []);
});
