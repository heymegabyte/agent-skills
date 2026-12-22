import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import {
  applyScopedLearning,
  createLearningStore,
  verifyLearningStore,
} from '../bin/scoped-learning-router.ts';

const root = new URL('../04-preference-and-memory/', import.meta.url);
const read = (name) => readFileSync(new URL(name, root), 'utf8');
const skill = read('SKILL.md');
const names = [
  ...skill
    .split('submodules:\n')[1]
    .split('\n---')[0]
    .matchAll(/^  - (.+\.md)$/gm),
].map((match) => match[1]);

test('preference guidance keeps authority and personal claims scoped across every submodule', () => {
  const modules = readdirSync(root).filter((name) => name.endsWith('.md') && name !== 'SKILL.md');
  assert.deepEqual([...names].sort(), modules.sort());
  for (const name of ['SKILL.md', ...names]) {
    const body = read(name);
    assert.doesNotMatch(
      body,
      /approval\s*=\s*silence|silence\s*=\s*approval|emdash projects user-push/i,
      name,
    );
    assert.doesNotMatch(
      body,
      /3,102 ChatGPT|10,255 messages|emotional triggers|genuine gaps|\d+ rejections/i,
      name,
    );
  }
});

test('documented preference is scoped and cannot be confirmed by confidence alone', () => {
  const example = read('brian-voc-data.md').match(/^```json\n([\s\S]+?)\n```/m);
  assert.ok(example, 'missing preference example');
  const candidate = JSON.parse(example[1]);
  assert.equal(candidate.kind, 'preference');
  assert.equal(candidate.scope, 'project');
  const empty = createLearningStore();
  const options = { recordedAt: '2026-12-21T12:00:00Z', expectedRevision: 0 };
  for (const override of [
    { explicit: false, confidence: 1 },
    { privacy: 'private' },
    { projectId: undefined },
    { provenanceIds: [] },
  ]) {
    assert.throws(() => applyScopedLearning(empty, { ...candidate, ...override }, options));
  }
  const first = applyScopedLearning(empty, candidate, options);
  assert.equal(first.record.destination, 'scoped-preference-store');
  const correction = {
    ...candidate,
    id: 'example-correction',
    value: 'Use a compact table for release results.',
    provenanceIds: ['example-correction'],
  };
  assert.throws(() => applyScopedLearning(first.store, correction, options), /revision conflict/);
  const second = applyScopedLearning(first.store, correction, { ...options, expectedRevision: 1 });
  const other = applyScopedLearning(
    second.store,
    { ...candidate, id: 'separate', projectId: 'separate-project' },
    options,
  );
  assert.deepEqual(
    other.store.records.map((entry) => entry.revision),
    [1, 2, 1],
  );
  verifyLearningStore(other.store);
});

test('product guidance distinguishes targets, evidence and active billing choice', () => {
  const guide = read('wisdom-and-human-psychology.md');
  assert.doesNotMatch(
    guide,
    /hard numbers from studies|annual first|max 7 options|3 tiers > 5|\d+% conversion/i,
  );
  for (const path of [
    'target-size-minimum.html',
    'target-size-enhanced.html',
    'use-of-color.html',
  ]) {
    assert.ok(guide.includes('https://www.w3.org/WAI/WCAG22/Understanding/' + path));
  }
  assert.match(guide, /24 × 24 CSS pixels/);
  assert.match(guide, /44 × 44 CSS pixels/);
  assert.match(guide, /choose the billing interval/i);
});

test('both generated Codex guides resolve all three canonical references', () => {
  for (const file of ['04-preference-and-memory.md', 'preference-and-memory/SKILL.md']) {
    const url = new URL('../.agents/skills/' + file, import.meta.url);
    const body = readFileSync(url, 'utf8');
    const links = [...body.matchAll(/\]\(([^)]+\.md)\)/g)].map(
      (match) => new URL(match[1], url).href,
    );
    for (const name of names) {
      const canonical = new URL(name, root).href;
      assert.ok(links.includes(canonical), name);
    }
    assert.doesNotMatch(body, /silence\s*=\s*approval|emdash projects user-push/i);
  }
});

test('each preference guide checks save requests before routing a candidate', () => {
  for (const entry of [
    skill,
    ...['04-preference-and-memory.md', 'preference-and-memory/SKILL.md'].map((name) =>
      readFileSync(new URL('../.agents/skills/' + name, import.meta.url), 'utf8'),
    ),
  ]) {
    assert.match(entry, /explicit save requests.*authorization.*scope.*privacy.*destination/i);
    for (const kind of ['user', 'feedback', 'project', 'reference']) {
      assert.ok(entry.includes('**' + kind + '**'), kind);
    }
    assert.match(entry, /preferences require explicit confirmation at every confidence level/i);
    assert.match(entry, /expectedRevision.*reread after a conflict/);
  }
});
