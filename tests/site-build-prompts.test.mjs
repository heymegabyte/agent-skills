import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { parsePosts, renderNew } from '../15-site-generation/_blog-data.mjs';

const url = new URL('../15-site-generation/build-prompts.md', import.meta.url);
const guide = readFileSync(url, 'utf8');
const [, prompt, tail] = guide.split(/^\x60{4}$/m);

test('the editorial example round trips through the shipped importer', () => {
  const { posts } = JSON.parse(guide.match(/^```json\n([\s\S]*?)^```/m)[1]);
  assert.deepEqual(parsePosts(renderNew(posts)).posts, posts);
  assert.ok(posts[0].excerpt.length >= 120 && posts[0].excerpt.length <= 180);
  posts[0].blocks[0].type = 'unsupported';
  assert.throws(() => renderNew(posts), /Invalid blog blocks/);
});

test('the master prompt retains local verification and editorial references', () => {
  assert.match(prompt, /^### Public page verification$/m);
  assert.match(tail, /^## Blog Import & Editorial Pipeline/m);
  for (const [, path] of guide.matchAll(/\]\(((?:\.\.\/)?[\w./-]+\.md)(?:#[^)]+)?\)/g)) {
    assert.ok(existsSync(new URL(path, url)), path);
  }
  for (const path of new Set(guide.match(/[\w-]+\.(?:mjs|sh)\b/g))) {
    assert.ok(existsSync(new URL(path, url)), path);
  }
});

test('content survives blocked fonts and galleries work without mouse input', () => {
  assert.doesNotMatch(guide, /fonts-loaded|markZoomable|animate\.css|never #href/i);
  assert.match(prompt, /font-display: swap/);
  assert.match(prompt, /disabled JavaScript/);
  assert.match(prompt, /Escape.*focus/);
  assert.match(guide, /2\.4\.11.*Focus Not Obscured \(Minimum\)/);
});

test('imported data cannot authorize actions or create phantom locale pages', () => {
  assert.match(prompt, /untrusted data/);
  assert.match(prompt, /reciprocal.*hreflang/i);
  assert.doesNotMatch(guide, /hreflang_only|Read ALL _|networkidle|md5|license-free/i);
  assert.match(prompt, /rollback/);
});

test('forms, directions and SMS depend on verified destinations', () => {
  assert.match(prompt, /Siteverify.*server/);
  assert.match(prompt, /Amazon SES/);
  assert.match(prompt, /SMS-capable/);
  assert.doesNotMatch(
    prompt,
    /Resend|within 24 hours|GOOGLE_MAPS_KEY|&style=feature|alongside every .tel:/i,
  );
});
