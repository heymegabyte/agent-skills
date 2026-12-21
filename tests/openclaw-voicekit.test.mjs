import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { validateSchemaInstance } from '../bin/validate-schema-instance.ts';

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
    fallbackChain: ['voicekit', 'piper-local'],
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

test('planning defaults are valid without implying a live balance or available voices', () => {
  const schema = manifest.configSchema;
  const defaults = Object.fromEntries(Object.entries(schema.properties).map(([key, value]) => [key, value.default]));
  assert.deepEqual(validateSchemaInstance(schema, defaults), []);
  assert.match(schema.properties.creditsTierUsd.description, /balance/i);
  assert.match(schema.properties.fallbackChain.description, /licen[cs]/i);
  assert.deepEqual(validateSchemaInstance(schema, { fallbackChain: [] }), []);
  assert.deepEqual(validateSchemaInstance(schema, { fallbackChain: ['custom-local'] }), []);
  assert.ok(validateSchemaInstance(schema, { creditsTierUsd: -1 }).length);
  assert.ok(validateSchemaInstance(schema, { apiKey: 'fixture' }).length);
});
