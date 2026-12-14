import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';

function fixture(t, files) {
  const root = mkdtempSync(join(tmpdir(), 'links # '));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'bin/lib'), { recursive: true });
  for (const name of ['audit-crosslinks.mjs', 'lib/crosslinks.mjs']) {
    const source = new URL('../bin/' + name, import.meta.url);
    copyFileSync(source, join(root, 'bin', name));
  }
  for (const [file, text] of Object.entries(files)) {
    const path = join(root, file);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, text);
  }
  const run = (...args) => {
    const result = spawnSync(process.execPath, [join(root, 'bin/audit-crosslinks.mjs'), ...args], {
      encoding: 'utf8', cwd: tmpdir(), timeout: 15000, maxBuffer: 8 * 1024 * 1024,
    });
    assert.ifError(result.error);
    return result;
  };
  const report = (code = 0) => {
    const result = run('--ci', '--json');
    assert.equal(result.status, code, result.stderr);
    return JSON.parse(result.stdout);
  };
  return { root, run, report };
}

test('resolve catalog identities and scan numbered skill entries once', t => {
  const f = fixture(t, {
    'rules/base.md': '[[base#section]] [[cmd]] [[nested/leaf]] [[02-build]] [[build]] [[tool]] [[bin]]',
    'rules/nested/leaf.md': '[[rules/base.md]] [[commands/cmd]] [[base.md|caption]]',
    'commands/cmd.md': '[[guide]] [[02-build/guide]] [[skills/tool/SKILL.md]]',
    '02-build/guide.md': 'A supporting file [[ignored]]',
    '02-build/SKILL.md': '[[base]]\r\n[[new-missing|label]]',
    'skills/tool/SKILL.md': 'target only',
  });
  const data = f.report(1);
  assert.deepEqual(data.summary, { filesScanned: 4, totalLinks: 15, brokenCount: 1,
    distinctBrokenSlugCount: 1, distinctBrokenSlugs: ['new-missing'] });
  assert.deepEqual(data.broken, [{ file: '02-build/SKILL.md', line: 2, slug: 'new-missing', confidence: 'HIGH' }]);
});

test('honor fence character, length and closing grammar with original line numbers', t => {
  const f = fixture(t, { 'rules/base.md': [
    '  ~~~sh', '[[example]]', '```', '[[still-example]]', '~~~',
    '````', '```', '[[hidden]]', '```` more', '[[hidden]]', '`````',
    '[[outside]]', '~~~', '[[unclosed]]',
  ].join('\r') });
  assert.deepEqual(f.report(1).broken.map(x => [x.slug, x.line]), [['outside', 12]]);
});

test('distinguish code examples, quoted slugs, escapes and comments', t => {
  const f = fixture(t, { 'rules/base.md': [
    '`[[sample]]` ``alpha ` [[hidden]] ` omega`` [[`real`#anchor]]',
    '<!-- [[example]]', '[[example]] --> [[visible]]',
    '\\[[escaped]] `open [[hidden]]', '[[hidden]] close` [[after]]',
    '`unclosed [[last]] [[#same-file]] [[ ]]',
  ].join('\n') });
  const data = f.report(1);
  assert.deepEqual(data.broken.map(x => [x.slug, x.line]), [['real', 1], ['visible', 3], ['after', 5], ['last', 6]]);
  assert.equal(data.summary.totalLinks, 4);
});

test('avoid accepting redirected paths and directories as rule files', t => {
  const f = fixture(t, {
    'rules/source.md': '[[folder]] [[alias]] [[../outside]] [[mirror/note]] [[outside]]',
    'rules/folder.md/more.md': '', 'outside.md': '', 'other/note.md': '[[ignored]]',
  });
  symlinkSync('../outside.md', join(f.root, 'rules/alias.md'));
  symlinkSync('../other', join(f.root, 'rules/mirror'));
  const data = f.report(1);
  assert.equal(data.summary.filesScanned, 2);
  assert.deepEqual(data.broken.map(x => x.slug), ['folder', 'alias', '../outside', 'mirror/note', 'outside']);
});

test('unknown options and an empty inventory cannot report success', t => {
  const f = fixture(t, {});
  for (const args of [['--check'], ['ignored'], ['--json', '--ci']]) {
    const result = f.run(...args);
    assert.equal(result.status, 2);
    assert.equal(result.stdout, '');
    assert.ok(result.stderr);
  }
});

test('preserve human summary, advisory success and deterministic duplicate counts', t => {
  const f = fixture(t, { 'rules/z.md': '[[zebra]]', 'rules/a.md': '[[alpha]] [[zebra]]' });
  const human = f.run();
  assert.equal(human.status, 0);
  assert.match(human.stdout, /Broken links\s*:\s*3/);
  const data = f.report(1);
  assert.deepEqual(data.summary.distinctBrokenSlugs, ['alpha', 'zebra']);
  assert.deepEqual(data.broken.map(row => row.file), ['rules/a.md', 'rules/a.md', 'rules/z.md']);
});

test('pipe a complete JSON report above the stdout high-water mark', t => {
  const f = fixture(t, { 'rules/sample.md': '[[missing]]\n'.repeat(6000) });
  const data = f.report(1);
  assert.equal(data.broken.length, 6000);
  assert.equal(data.broken.at(-1).line, 6000);
});

test('a paragraph break within a comment cannot expose examples or open a fence', t => {
  const f = fixture(t, { 'rules/examples.md': [
    '<!-- examples', '', '[[hidden]]', '```', '--> [[visible]]',
  ].join('\n') });
  assert.deepEqual(f.report(1).broken.map(x => [x.slug, x.line]), [['visible', 5]]);
});
