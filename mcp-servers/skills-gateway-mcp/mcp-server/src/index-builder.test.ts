import assert from 'node:assert/strict';
import { linkSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test, { type TestContext } from 'node:test';
import {
  buildIndex, INDEX_FILENAME, markdownHeadings, parseFrontmatter, reindexPaths,
  serialiseIndex, stripFrontmatter, writeIndexCache,
} from './index-builder.js';

function fixture(t: TestContext) {
  const root = mkdtempSync(join(tmpdir(), 'gateway index '));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  function write(path: string, text: string) {
    const name = join(root, path);
    mkdirSync(dirname(name), { recursive: true });
    writeFileSync(name, text);
  }
  return { root, write };
}

test('decode YAML scalars, comments, multiline sequences and top-level keys only', () => {
  const header = [
    '\uFEFF---', "name: 'it''s valid' # note", 'priority: 2 # ordered',
    'description: "Search \\"quoted\\" text #1"', 'tags: [', '  "one, two",', '  three,', ']',
    'paths:', '  - "*.md" # include', 'metadata:', '  tags:', '    - unrelated', '---',
  ].join('\r\n');
  const body = '\r\n## Example\r\nTail  \r\n';
  const text = header + '\r\n' + body;
  const expected = {
    name: "it's valid", priority: 2, description: 'Search "quoted" text #1',
    tags: ['one, two', 'three'], paths: ['*.md'],
  };
  const result = parseFrontmatter(text);
  assert.deepEqual(result, expected);
  (result.tags as string[]).pop();
  result.name = 'other';
  assert.deepEqual(parseFrontmatter(text), expected);
  assert.deepEqual(parseFrontmatter(text.replace('three', 'four')).tags, ['one, two', 'four']);
  assert.equal(stripFrontmatter(text), body);
});

test('ambiguous duplicate metadata is ignored and alias nodes are not expanded', () => {
  assert.deepEqual(parseFrontmatter('---\nname: one\nname: two\n---\n'), {});
  assert.deepEqual(parseFrontmatter('---\nname: &id example\ndescription: *id\n---\n'), { name: 'example' });
});

test('description, headings and summary agree on fenced samples', t => {
  const { root, write } = fixture(t);
  write('rules/a.md', [
    '   ~~~txt', 'ghost.', '# Example', '  ~~~',
    '````md', '```', 'nested.', '````', '## Real ###', 'Read this.',
  ].join('\n'));
  write('rules/b.md', '~~~\n# Hidden\nUnfinished.');
  const [a, b] = buildIndex(root).entries;
  assert.equal(a.summary, 'Read this.');
  assert.equal(a.description, a.summary);
  assert.deepEqual(a.sections, ['Real']);
  assert.equal(b.summary, '');
  assert.deepEqual(b.sections, []);
  assert.deepEqual(markdownHeadings(['```bad`info', '## Visible', '## ###']).map(h => h.title), ['Visible', '']);
});

test('a bounded summary never ends halfway through a supplementary character', t => {
  const { root, write } = fixture(t);
  write('rules/emoji.md', 'x'.repeat(299) + '🌍' + 'x'.repeat(298) + '🌊');
  const entry = buildIndex(root).entries[0];
  assert.equal(entry.description, 'x'.repeat(299));
  assert.equal(entry.summary, 'x'.repeat(299) + '🌍' + 'x'.repeat(298));
});

test('editing a nested mirror does not revive a duplicate reference', t => {
  const { root, write } = fixture(t);
  const path = '02-local/skills/example/guide.md';
  write('skills/example/SKILL.md', '# Package');
  write(path, '# Duplicate');
  const previous = buildIndex(root);
  write(path, '# Changed');
  const next = reindexPaths(root, previous, [path]).index;
  assert.deepEqual(next.entries, buildIndex(root).entries);
  assert.equal(next.digest, previous.digest);
});

test('cache publication replaces a snapshot without editing the previous file in place', t => {
  const { root, write } = fixture(t);
  const target = join(root, INDEX_FILENAME);
  const backup = join(root, 'backup');
  write(INDEX_FILENAME, 'old');
  linkSync(target, backup);
  const index = buildIndex(root);
  assert.equal(writeIndexCache(root, index), true);
  assert.equal(readFileSync(backup, 'utf8'), 'old');
  assert.equal(readFileSync(target, 'utf8'), serialiseIndex(index));
  rmSync(target);
  mkdirSync(target);
  assert.equal(writeIndexCache(root, index), false);
  assert.deepEqual(readdirSync(root).sort(), [INDEX_FILENAME, 'backup']);
});
