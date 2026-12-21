import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  realpathSync,
  renameSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

const script = 'bin/check-skill-pack-claim.sh';
const manifest = '01-example/SKILL.md';
const valid = "---\r\nname: example\r\ndescription: Example\r\npack: 'core'\r\n---\r\n";

function fixture(t) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'packs "quoted" ')));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const file = (path) => join(root, path);
  for (const path of ['bin/lib', '_packs', '01-example', 'other/bin']) {
    mkdirSync(file(path), { recursive: true });
  }
  for (const name of [
    script,
    'bin/lib/emit-json.sh',
    'bin/lib/skill_audit.py',
    'bin/lib/skill_metadata.py',
    'bin/lib/pack_contract.py',
    'bin/lib/lint_report.py',
  ]) {
    copyFileSync(new URL('../' + name, import.meta.url), file(name));
  }
  writeFileSync(file(manifest), valid);
  writeFileSync(
    file('_packs/core.yml'),
    'name: core\ndescription: Sample\nmembers:\n  - 01-example\n',
  );
  writeFileSync(
    file('_packs/tools.yml'),
    'name: tools\ndescription: Tools\nmembers:\n  - bin/test\n  - rules/test\n',
  );
  const options = {
    cwd: root,
    env: {
      HOME: process.env.HOME,
      GIT_CONFIG_GLOBAL: '/dev/null',
      PATH: process.env.PATH,
      GIT_CONFIG_NOSYSTEM: '1',
    },
    encoding: 'utf8',
    timeout: 5000,
  };
  const run = (...args) => spawnSync('bash', [script, ...args], options);
  function classify(result) {
    writeFileSync(file('report.json'), result.stdout);
    const lint = spawnSync(
      'python3',
      ['-B', 'bin/lib/lint_report.py', 'report.json', String(result.status), 'skill-pack-claim'],
      options,
    );
    assert.equal(lint.status, 0, lint.stderr);
    return lint.stdout.trim();
  }
  return { file, run, classify, options };
}

function rejected(result) {
  assert.equal(result.status, 2, result.stderr || result.stdout);
  assert.equal(result.stdout, '');
  assert.ok(result.stderr.trim());
}

test('human and JSON modes preserve the shared report and drift kinds', (t) => {
  const { file, run, classify } = fixture(t);
  const human = run();
  assert.equal(human.status, 0, human.stderr);
  assert.equal(human.stdout, '');
  assert.match(human.stderr, /1 skills .* 0 issues/);
  const clean = run('--json');
  assert.equal(classify(clean), 'clean');
  assert.deepEqual(JSON.parse(clean.stdout).summary, {
    total_skills: 1,
    total_packs: 2,
    drift_count: 0,
    exit: 0,
  });
  for (const [claim, kind] of [
    ['absent', 'pack_file_missing'],
    ['tools', 'skill_not_in_claimed_pack'],
    ['null', 'invalid_metadata'],
  ]) {
    writeFileSync(file(manifest), valid.replace("'core'", claim));
    const drift = run('--json');
    assert.equal(classify(drift), 'drift');
    assert.equal(drift.status, 1);
    const [row] = JSON.parse(drift.stdout).drift;
    assert.equal(row.kind, kind);
    assert.deepEqual(row.actual_packs, ['core']);
  }
});

test('invalid options and operands are usage errors', (t) => {
  const { run } = fixture(t);
  for (const args of [['--jsno'], ['--json', '--json'], ['--json', 'extra'], ['']]) {
    const result = run(...args);
    rejected(result);
    assert.match(result.stderr, /Usage/);
  }
});

test('missing manifests, removed categories and empty inventories fail lint', (t) => {
  const { file, run, classify } = fixture(t);
  mkdirSync(file('02-incomplete'));
  const result = run('--json');
  rejected(result);
  assert.equal(classify(result), 'fail');
  assert.match(result.stderr, /02-incomplete/);
  rmSync(file('02-incomplete'), { recursive: true });
  renameSync(file('01-example'), file('hidden'));
  const missing = run('--json');
  rejected(missing);
  assert.match(missing.stderr, /01-example/);
  rmSync(file('_packs/core.yml'));
  rejected(run('--json'));
});

test('linked categories, manifests and pack files cannot supply evidence', (t) => {
  const { file, run } = fixture(t);
  for (const path of ['01-example', manifest, '_packs/core.yml']) {
    renameSync(file(path), file('copy'));
    symlinkSync(file('copy'), file(path));
    rejected(run('--json'));
    rmSync(file(path));
    renameSync(file('copy'), file(path));
  }
});

test('malformed YAML in pack declarations is a setup failure', (t) => {
  const { file, run } = fixture(t);
  writeFileSync(file('_packs/core.yml'), 'name: [');
  rejected(run('--json'));
  rejected(run());
});

test('CDPATH cannot redirect the audit or contaminate a JSON envelope', (t) => {
  const { file, run, options } = fixture(t);
  options.env.CDPATH = file('other');
  const result = run('--json');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(result.stdout).meta.repo, options.cwd);
});

test('a checkout root module cannot shadow the Python audit dependencies', (t) => {
  const { file, run } = fixture(t);
  writeFileSync(file('yaml.py'), 'raise RuntimeError("root module loaded")\n');
  const result = run('--json');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(result.stdout).summary.total_skills, 1);
});
