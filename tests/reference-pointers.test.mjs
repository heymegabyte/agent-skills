import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';

const checker = join(import.meta.dirname, '../bin/check-reference-pointers.mjs');

function fixture(t, files) {
  const root = mkdtempSync(join(tmpdir(), 'reference catalog # '));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const [name, text] of Object.entries(files)) {
    const file = join(root, name);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, text);
  }
  function run(...flags) {
    const result = spawnSync(process.execPath, [checker, '--root', root, ...flags], {
      cwd: tmpdir(), encoding: 'utf8', timeout: 15000, maxBuffer: 4 * 1024 * 1024,
    });
    assert.ifError(result.error);
    return result;
  }
  return { root, run };
}

test('checks every canonical skill, Markdown resource and rule exactly once', t => {
  const { root, run } = fixture(t, {
    '01-core/SKILL.md': 'reference/one.md',
    '01-core/guide.md': '[two](../reference/two.md)',
    'extra/SKILL.md': 'reference/three.md',
    'skills/tool/SKILL.md': 'reference/four.md',
    'skills/tool/references/a.md': '[five](../../../reference/five.md#one)',
    'rules/sub/a.md': 'reference/six.md',
    'node_modules/SKILL.md': 'reference/ignore.md',
    '.internal/SKILL.md': 'reference/ignore.md',
  });
  symlinkSync('../01-core', join(root, 'skills/core'), 'dir');
  for (const flags of [[], ['--ci']]) {
    const result = run(...flags);
    assert.equal(result.status, flags.length, result.stderr);
    assert.match(result.stdout, /6 pointers .* 6 broken/);
    assert.equal(result.stderr.match(/BROKEN/g).length, 6);
    assert.doesNotMatch(result.stderr, /ignore|skills\/core/);
  }
});

test('resolve repository references and ignore unrelated URLs, placeholders and suffixes', t => {
  const { run } = fixture(t, {
    'rules/a.md': [
      'See `reference/topic.md` and [guide](../reference/api/topic%20two.md?raw=1#usage).',
      'https://github.com/heymegabyte/agent-skills/blob/main/reference/topic.md',
      'https://example.org/reference/out.md https://site.invalid/api-reference/other.md',
      'reference/<topic>.md reference/x.md reference/template.md.tpl reference/file.mdx',
    ].join('\n'),
    'reference/topic.md': 'ok',
    'reference/api/topic two.md': 'ok',
    'reference/other.md': 'unused',
  });
  const result = run('--ci');
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /3 pointers .* 2 unique targets .* 0 broken .* 1 orphan/);
  assert.match(result.stderr, /other\.md/);
});

test('wrong relative depth and escaping or malformed names cannot pass', t => {
  const { run } = fixture(t, {
    'rules/a.md': '[bad](../../reference/found.md) reference/../found.md reference/%ZZ.md',
    'reference/found.md': 'ok',
  });
  const result = run('--ci');
  assert.equal(result.status, 1);
  assert.match(result.stdout, /3 broken/);
});

test('directories cannot stand in for Markdown files', t => {
  const { root, run } = fixture(t, { 'rules/a.md': 'reference/missing.md' });
  mkdirSync(join(root, 'reference/missing.md'), { recursive: true });
  assert.equal(run('--ci').status, 1);
});

test('empty catalogs, invalid options and symlinks cannot return partial reports', t => {
  const { root, run } = fixture(t, { 'rules/a.md': 'reference/a.md', 'reference/a.md': 'ok' });
  const empty = fixture(t, {});
  for (const result of [empty.run(), run('--unknown'), run('--root', ' ')]) {
    assert.equal(result.status, 2);
    assert.equal(result.stdout, '');
  }
  for (const group of ['reference', 'rules']) {
    const link = join(root, group, 'redirect.md');
    symlinkSync('a.md', link);
    const result = run();
    assert.equal(result.status, 2);
    assert.equal(result.stdout, '');
    rmSync(link);
  }
});

test('complete diagnostics reach the caller even on CI failure', t => {
  const { run } = fixture(t, { 'rules/a.md': 'reference/missing.md\n'.repeat(3000) });
  const result = run('--ci');
  assert.equal(result.status, 1);
  assert.equal(result.stderr.match(/BROKEN/g).length, 3000);
});

test('incomplete root skills and invalid UTF-8 stop discovery', t => {
  const { root, run } = fixture(t, { 'rules/a.md': 'ok', 'bad/SKILL.md/other.md': 'ok' });
  assert.equal(run('--ci').status, 2);
  rmSync(join(root, 'bad'), { recursive: true });
  writeFileSync(join(root, 'rules/a.md'), Buffer.from([0xff]));
  const invalid = run('--ci');
  assert.equal(invalid.status, 2);
  assert.equal(invalid.stdout, '');
});

test('an alias cannot escape or target a non-skill', t => {
  const { root, run } = fixture(t, { 'rules/a.md': 'ok', 'skills/tool/SKILL.md': 'ok' });
  symlinkSync('../rules', join(root, 'skills/alias'), 'dir');
  assert.equal(run('--ci').status, 2);
});
