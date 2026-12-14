import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const site = new URL('../15-site-generation/', import.meta.url);
const media = new URL('../12-media-orchestration/', import.meta.url);
const read = (base, file) => readFileSync(new URL(file, base), 'utf8');
const acquisition = read(site, 'media-acquisition.md');
const release = read(media, 'build-breaking-rules.md');

test('planned hero starts unresolved and has a usable brief', () => {
  const slot = JSON.parse(acquisition.match(/```json\n([\s\S]+?)\n```/)[1]);
  assert.deepEqual(slot.source_chain, ['original', 'generation', 'licensed_stock']);
  assert.equal(slot.required, true);
  assert.equal(slot.relevance_floor, 8);
  assert.equal(slot.regen_attempts, 0);
  for (const key of ['filled_by', 'filled_url', 'filled_score']) assert.equal(slot[key], null);
  const [width, height] = slot.aspect.split(':').map(Number);
  assert.equal(width * slot.min_dims[1], height * slot.min_dims[0]);
  for (const token of [slot.topic_intent, slot.aspect, ...slot.brand_palette]) {
    assert.ok(token && slot.dalle_prompt.includes(token), token);
  }
  assert.match(slot.negative_prompt, /watermarks/i);
});

test('both guides apply the parent limits and block unresolved required slots', () => {
  for (const guide of [acquisition, release]) {
    for (const term of ['8/10', 'five attempts', 'three attempts', '_unfillable_slots.json',
      '150KB', '200KB', '500KB', '1200×630', '100KB']) {
      assert.ok(guide.includes(term), term);
    }
    assert.match(guide, /unresolved required slots block release/i);
    assert.doesNotMatch(guide, /published_with|ElevenLabs|cache aggressively|dedupeAltText|closeBundle/);
  }
});

test('local references resolve and both review checks are named', () => {
  for (const [base, guide] of [[site, acquisition], [media, release]]) {
    for (const [, path] of guide.matchAll(/\]\((?!https?:)([^)#]+)(?:#[^)]*)?\)/g)) {
      assert.ok(existsSync(new URL(path, base)), path);
    }
    const checks = new Set([...guide.matchAll(/\b(validate-[\w-]+\.mjs)\b/g)].map((m) => m[1]));
    for (const name of ['validate-image-relevance.mjs', 'validate-photo-authenticity.mjs']) {
      assert.ok(checks.has(name), name);
    }
    for (const name of checks) assert.ok(existsSync(new URL(name, site)), name);
  }
});
