import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'budget-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'bin/lib'), { recursive: true });
  mkdirSync(join(root, 'rules'));
  const script = 'bin/audit-always-load-budget.mjs';
  for (const file of [script, 'bin/skill-router.py', 'bin/lib/skill_metadata.py', 'bin/lib/pack_contract.py']) {
    copyFileSync(new URL('../' + file, import.meta.url), join(root, file));
  }
  return {
    put(file, text) {
      mkdirSync(dirname(join(root, file)), { recursive: true });
      writeFileSync(join(root, file), text);
    },
    run(...args) {
      return spawnSync(process.execPath, [join(root, script), ...args], { encoding: 'utf8' });
    },
  };
}

test('classifies top-level metadata and exact wildcard entries across router sources', t => {
  const { put, run } = fixture(t);
  put('tools/SKILL.md', '---\npriority: "1"\npaths: ["*"]\n---\n');
  put('skills/local/SKILL.md', '---\nname: local\npriority: 1\n---\n');
  put('rules/scoped.md', '---\npaths: ["*.ts"]\n---\n');
  put('rules/example.md', '---\ndescription: |\n  paths: ["*"]\n---\npriority: 1');
  put('rules/flow.md', '---\npaths: ["*.ts", "*"]\n---\n');
  put('rules/block.md', '---\r\npaths:\r\n  - "*.js"\r\n  - "*"\r\n---\r\n');
  const result = run('--json');
  assert.equal(result.status, 0, result.stderr);
  const report = JSON.parse(result.stdout);
  assert.equal(report.tier1.rules, 1);
  assert.equal(report.eligible.rules, 3);
  assert.deepEqual(report.heaviest.map(row => row.file).sort(), ['rules/block.md', 'rules/flow.md', 'tools/SKILL.md']);
});

test('rejects malformed metadata without partial totals', t => {
  const { put, run } = fixture(t);
  put('01-tools/SKILL.md', '---\npriority: 1\npriority: 2\n---\n');
  const result = run('--json');
  assert.notEqual(result.status, 0);
  assert.equal(result.stdout, '');
  assert.match(result.stderr, /01-tools\/SKILL.md/);
});

test('checks both inclusive limits with rounded UTF-8 file bytes and drains reports', t => {
  const { put, run } = fixture(t);
  for (const [header, cap] of [['priority: 1', 38000], ['paths: ["*"]', 68000]]) {
    const prefix = '---\n' + header + '\n---\né';
    const text = prefix + 'x'.repeat(cap * 4 - Buffer.byteLength(prefix));
    put('rules/test.md', text);
    assert.equal(run('--ci').status, 0);
    put('rules/test.md', text + 'x');
    const ci = run('--ci', '--json');
    assert.equal(ci.status, 1);
    assert.equal(JSON.parse(ci.stdout).eligible.tokens, cap + 1);
    const report = run();
    assert.equal(report.status, 0);
    assert.match(report.stdout, /OVER/);
  }
});
