import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'priority check '));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'rules'));
  function write(file, header) {
    const path = join(root, file);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, '---\r\n' + header + '\r\n---\r\npriority: wrong in body\n');
  }
  function run(...args) {
    const script = join(import.meta.dirname, '../bin/check-priority-format.mjs');
    const result = spawnSync(process.execPath, [script, '--root', root, ...args], {
      encoding: 'utf8',
      timeout: 10000,
    });
    assert.ifError(result.error);
    return result;
  }
  return { root, run, write };
}

test('check YAML semantics and count each root or portable source once', (t) => {
  const { root, run, write } = fixture(t);
  write('rules/inline.md', 'priority: 1 # tier one');
  write('rules/nested.md', 'metadata:\n  priority: high');
  write('01-demo/SKILL.md', '{name: demo, priority: 5}');
  write('skills/extra/SKILL.md', 'name: extra\npriority: medium');
  symlinkSync('../01-demo', join(root, 'skills/demo'));
  const result = run('--ci', '--json');
  assert.equal(result.status, 1, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), {
    summary: { checked: 3, bad: 1 },
    violations: [{ file: 'skills/extra/SKILL.md', raw: 'medium' }],
  });
  assert.equal(run('--json').status, 0);
});

test('reject coercions, nonpositive values, ambiguous headers and malformed YAML', (t) => {
  const { run, write } = fixture(t);
  const headers = ['1.0', 'true', '0', '-1', '"2"', 'null', '[1]', '2\npriority: 3', '[broken'];
  headers.forEach((value, i) => write('rules/' + i + '.md', 'priority: ' + value));
  const result = run('--json', '--ci');
  assert.equal(result.status, 1);
  const { summary, violations } = JSON.parse(result.stdout);
  assert.deepEqual(summary, { checked: headers.length, bad: headers.length });
  assert.equal(new Set(violations.map((row) => row.file)).size, headers.length);
});

test('bad flags, empty catalogs and missing inputs never certify a clean scan', (t) => {
  const { root, run, write } = fixture(t);
  assert.equal(run('--json', '--ci').status, 2);
  write('rules/demo.md', 'priority: 2');
  assert.equal(run('--ci').status, 0);
  assert.equal(run('--cj').status, 2);
  symlinkSync('missing', join(root, 'rules/bad.md'));
  const failed = run('--json', '--ci');
  assert.equal(failed.status, 2);
  assert.equal(failed.stdout, '');
});

test('missing rule directory or dangling skill entry cannot shrink a successful scan', (t) => {
  const { root, run, write } = fixture(t);
  write('01-demo/SKILL.md', 'name: demo\npriority: 4');
  rmSync(join(root, 'rules'), { recursive: true });
  assert.equal(run('--ci').status, 2);
  write('rules/ok.md', 'priority: 2');
  mkdirSync(join(root, '02-other'));
  symlinkSync('missing', join(root, '02-other/SKILL.md'));
  assert.equal(run('--ci').status, 2);
});
