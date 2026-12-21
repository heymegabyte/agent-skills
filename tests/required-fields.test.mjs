import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

const script = 'bin/check-skill-required-fields.sh';
const valid = '---\r\nname: example\r\ndescription: Test\r\n"priority": 1\r\npack: core\r\n---\r\n';

function fixture(t) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'fields "test" ')));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'bin/lib'), { recursive: true });
  for (const name of [
    script,
    'bin/lib/emit-json.sh',
    'bin/lib/skill_audit.py',
    'bin/lib/skill_metadata.py',
    'bin/lib/pack_contract.py',
    'bin/lib/lint_report.py',
  ]) {
    copyFileSync(new URL('../' + name, import.meta.url), join(root, name));
  }
  const env = {
    HOME: process.env.HOME,
    PATH: process.env.PATH,
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_CONFIG_GLOBAL: '/dev/null',
  };
  const run = (...args) =>
    spawnSync('bash', [join(root, script), ...args], {
      cwd: tmpdir(),
      env,
      encoding: 'utf8',
      timeout: 5000,
    });
  function classify(result) {
    const file = join(root, 'report.json');
    writeFileSync(file, result.stdout);
    const lint = spawnSync(
      'python3',
      ['-B', 'bin/lib/lint_report.py', file, String(result.status), 'skill-required-fields'],
      { cwd: root, env, encoding: 'utf8' },
    );
    assert.equal(lint.status, 0, lint.stderr);
    return lint.stdout.trim();
  }
  function category(text = valid) {
    mkdirSync(join(root, '01-example'), { recursive: true });
    writeFileSync(join(root, '01-example/SKILL.md'), text);
  }
  return { root, env, run, classify, category };
}

test('completed scans keep the human and lint JSON contracts', (t) => {
  const { category, root, run, classify } = fixture(t);
  category();
  const human = run();
  assert.equal(human.status, 0, human.stderr);
  assert.equal(human.stdout, '');
  assert.match(human.stderr, /1 skills .* 0 issues/);
  const clean = run('--json');
  assert.equal(classify(clean), 'clean');
  assert.equal(JSON.parse(clean.stdout).meta.repo, root);
  category(valid.replace('"priority": 1', 'priority: null'));
  const drift = run('--json');
  assert.equal(classify(drift), 'drift');
  assert.equal(JSON.parse(drift.stdout).drift[0].missing, 'priority');
  assert.equal(drift.status, 1);
});

test('unsupported arguments never start a successful audit', (t) => {
  const { category, run } = fixture(t);
  category();
  for (const args of [['--jsno'], ['--json', 'other'], ['--json', '--json']]) {
    const result = run(...args);
    assert.equal(result.status, 2);
    assert.match(result.stderr, /usage/i);
    assert.equal(result.stdout, '');
  }
});

test('empty and incomplete catalogs cannot supply clean lint evidence', (t) => {
  const { root, category, run, classify } = fixture(t);
  assert.equal(classify(run('--json')), 'fail');
  category();
  mkdirSync(join(root, '02-incomplete'));
  const result = run('--json');
  assert.equal(result.status, 2);
  assert.equal(result.stdout, '');
  assert.match(result.stderr, /02-incomplete/);
  assert.equal(classify(result), 'fail');
});

test('linked categories and manifests are rejected before reading them', (t) => {
  const { root, run } = fixture(t);
  const category = join(root, '01-example');
  const companion = join(root, 'other');
  mkdirSync(companion);
  writeFileSync(join(companion, 'SKILL.md'), valid);
  symlinkSync(companion, category);
  assert.equal(run('--json').status, 2);
  rmSync(category);
  mkdirSync(category);
  symlinkSync(join(companion, 'SKILL.md'), join(category, 'SKILL.md'));
  assert.equal(run('--json').status, 2);
});

test('CDPATH cannot redirect relative invocation to a different checkout', (t) => {
  const { root, category, env } = fixture(t);
  category();
  const other = join(root, 'other');
  mkdirSync(join(other, 'bin'), { recursive: true });
  const result = spawnSync('bash', [script, '--json'], {
    cwd: root,
    env: { ...env, CDPATH: other },
    encoding: 'utf8',
  });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(result.stdout).meta.repo, root);
});
