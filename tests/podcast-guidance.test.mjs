import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const media = new URL('../12-media-orchestration/', import.meta.url);
const read = (name) => readFileSync(new URL(name, media), 'utf8');
const guide = read('notebooklm-pipeline.md');
const gates = read('build-breaking-rules.md');
const blocks = (kind) =>
  [...guide.matchAll(/```(\w+)\n([\s\S]*?)\n```/g)]
    .filter((match) => match[1] === kind)
    .map((match) => match[2]);

test('plan all three media roles before requesting generation', () => {
  const [plan] = blocks('json').map(JSON.parse);
  const items = [plan.podcast, plan.infographic, plan.explainer_video];
  assert.equal(new Set(items.map((item) => item.slot_id)).size, 3);
  for (const item of items) {
    assert.equal(item.attempts, 0);
    assert.equal(item.status, 'planned');
    assert.equal(typeof item.required, 'boolean');
    assert.equal(item.filled_score, null);
  }
  assert.notEqual(plan.podcast.host_a.voice_id, plan.podcast.host_b.voice_id);
  assert.deepEqual(
    plan.infographic.panels.map((p) => p.panel_id),
    ['chart', 'process', 'illustration'],
  );
  assert.equal(plan.explainer_video.cf_stream_uid, null);
});

test('paid attempts respect shared reservations, unknown outcomes and exact limits', async () => {
  const [source] = blocks('js');
  assert.ok(source);
  const { canReserve } = await import('data:text/javascript,' + encodeURIComponent(source));
  const row = {
    authorized: true,
    status: 'planned',
    attempts: 0,
    quote: 12,
    site: { limit: 17, charged: 2, pending: 3 },
    daily: { limit: 100, charged: 70, pending: 18 },
  };
  assert.equal(canReserve(row), true);
  assert.equal(canReserve({ ...row, attempts: 2, status: 'retryable' }), true);
  for (const patch of [
    { attempts: 3 },
    { attempts: -1 },
    { authorized: false },
    { quote: null },
    { quote: 0 },
    { quote: 1.5 },
    { status: 'unknown' },
    { status: 'rejected' },
    { site: null },
    { site: { ...row.site, pending: 4 } },
    { daily: { ...row.daily, charged: 71 } },
    { daily: { ...row.daily, limit: Infinity } },
  ]) {
    assert.equal(canReserve({ ...row, ...patch }), false, JSON.stringify(patch));
  }
});

test('episode metadata agrees with the feed example and transcript belongs to the audio', () => {
  const [, graph] = blocks('json').map(JSON.parse);
  const [series, episode] = graph;
  const [rss] = blocks('xml');
  assert.equal(episode.partOfSeries['@id'], series['@id']);
  assert.equal(episode.associatedMedia['@type'], 'AudioObject');
  assert.equal(typeof episode.associatedMedia.transcript, 'string');
  assert.equal(episode.duration, 'PT1M15S');
  assert.match(rss, /<itunes:duration>75<\/itunes:duration>/);
  assert.match(rss, /<guid isPermaLink="false">[^<]+<\/guid>/);
  assert.ok(rss.includes('url="' + episode.associatedMedia.contentUrl + '"'));
  assert.match(rss, /length="[1-9]\d*" type="audio\/mpeg"/);
});

test('required releases, distribution approvals and real playback checks remain explicit', () => {
  for (const doc of [gates, guide]) {
    assert.match(doc, /three attempts/i);
    assert.match(doc, /unresolved required slots block release/i);
    assert.match(doc, /explicit authorization/i);
  }
  for (const term of [
    'VoiceKit',
    'WebVTT',
    'readyToStream',
    'focus return',
    '_unfillable_slots.json',
  ]) {
    assert.ok(guide.includes(term), term);
  }
  assert.doesNotMatch(
    guide,
    /api\.voicekit\.ai|auto-submit|skip-with-warning|validate-[\w-]+\.mjs|\$300/,
  );
});
