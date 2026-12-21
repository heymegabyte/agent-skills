import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

const script = 'bin/check-skill-submodules.sh';
const manifest = '---\r\nname: demo\r\ndescription: Test\r\nsubmodules: ["guide.md"]\r\n---\r\n';

function fixture(t) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'modules "audit" ')));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const file = name => join(root, name);
  mkdirSync(file('bin/lib'), { recursive: true });
  for (const path of [script, ...['emit-json.sh', 'skill_audit.py', 'skill_metadata.py', 'pack_contract.py']
    .map(name => 'bin/lib/' + name)]) {
    copyFileSync(new URL('../' + path, import.meta.url), file(path));
  }
  function run(...args) {
    const result = spawnSync('bash', [file(script), ...args], {
      cwd: tmpdir(), env: { PATH: process.env.PATH, HOME: process.env.HOME, CDPATH: root },
      encoding: 'utf8', timeout: 5000,
    });
    assert.ifError(result.error);
    return result;
  }
  function category(text = manifest) {
    mkdirSync(file('01-demo'));
    writeFileSync(file('01-demo/SKILL.md'), text);
  }
  return { file, root, run, category };
}

test('an independent checkout reports clean local modules in both modes', t => {
  const { root, file, run, category } = fixture(t);
  category();
  writeFileSync(file('01-demo/guide.md'), '# Guide');
  writeFileSync(file('02-not-a-category.txt'), '');
  const human = run();
  assert.equal(human.status, 0, human.stderr);
  assert.equal(human.stdout, '');
  assert.match(human.stderr, /1 skills .* 0 issues/);
  const result = run('--json');
  assert.equal(result.status, 0, result.stderr);
  const report = JSON.parse(result.stdout);
  assert.equal(report.meta.repo, root);
  assert.deepEqual(report.summary, { total_skills: 1, total_submodules: 1, drift_count: 0, exit: 0 });
  assert.deepEqual(report.drift, []);
});

test('reject unsupported or repeated options before scanning', t => {
  const { run, category, file } = fixture(t);
  category();
  writeFileSync(file('01-demo/guide.md'), '');
  for (const args of [['--jsno'], ['--json', '--json'], ['--json', 'other']]) {
    const result = run(...args);
    assert.equal(result.status, 2);
    assert.equal(result.stdout, '');
    assert.match(result.stderr, /Usage/);
  }
});

test('never publish an empty or partial inventory', t => {
  for (const kind of ['empty', 'missing', 'category link', 'manifest link', 'invalid encoding']) {
    const { run, category, file } = fixture(t);
    if (kind !== 'empty') {
      category();
      writeFileSync(file('01-demo/guide.md'), '');
      if (kind === 'category link') symlinkSync('01-demo', file('02-next'));
      else mkdirSync(file('02-next'));
      if (kind === 'manifest link') symlinkSync('../01-demo/SKILL.md', file('02-next/SKILL.md'));
      if (kind === 'invalid encoding') writeFileSync(file('02-next/SKILL.md'), Buffer.from([255]));
    }
    const result = run('--json');
    assert.equal(result.status, 2, kind);
    assert.equal(result.stdout, '');
    assert.ok(result.stderr.trim());
  }
});

test('missing, linked and non-file module paths are drift', t => {
  const { run, category, file } = fixture(t);
  category(manifest.replace('["guide.md"]', '\n  - missing.md\n  - link.md\n  - folder.md'));
  writeFileSync(file('outside.md'), 'external');
  symlinkSync('../outside.md', file('01-demo/link.md'));
  mkdirSync(file('01-demo/folder.md'));
  const result = run('--json');
  assert.equal(result.status, 1, result.stderr);
  const { drift, summary } = JSON.parse(result.stdout);
  assert.deepEqual(summary, { total_skills: 1, total_submodules: 3, drift_count: 3, exit: 1 });
  assert.deepEqual(drift.map(row => row.expected_path), ['01-demo/missing.md', '01-demo/link.md', '01-demo/folder.md']);
});

test('duplicate declarations stay visible as metadata drift', t => {
  const { run, category } = fixture(t);
  category(manifest.replace('["guide.md"]', '[guide.md, guide.md]'));
  const result = run('--json');
  assert.equal(result.status, 1);
  assert.match(JSON.parse(result.stdout).drift[0].errors[0], /duplicate submodule/);
});
