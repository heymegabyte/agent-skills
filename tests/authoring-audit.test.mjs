import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';

const script = join(import.meta.dirname, '../bin/audit-skill-authoring.mjs');
const description = 'description: >-\n  Describe the catalog.\n  Use when an author needs assistance.';
function catalog(t, files) {
  const root = mkdtempSync(join(tmpdir(), 'authoring test '));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const [path, text] of Object.entries(files)) {
    const file = join(root, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, text);
  }
  return (...args) => {
    const result = spawnSync(process.execPath, [script, '--root', root, ...args], {
      encoding: 'utf8', timeout: 30000, maxBuffer: 4 * 1024 * 1024,
    });
    assert.ifError(result.error);
    return result;
  };
}

test('quoted router dependencies across unnumbered skills and rules expose cycles', t => {
  const run = catalog(t, {
    'plain/SKILL.md': `---\n${description}\ndependsOn: ["rules/example"] # comment\n---\n`,
    'plain/__eval__.json': '{}',
    'rules/example.md': `---\n${description}\ndependsOn:\n  - 'plain'\n---\n`,
  });
  const result = run('--json', '--ci');
  assert.equal(result.status, 1, result.stderr);
  const report = JSON.parse(result.stdout);
  assert.equal(report.totalFiles, 2);
  assert.equal(report.dagStatus, 'CYCLE_DETECTED');
  assert.deepEqual(report.findings, { HIGH: 1, MEDIUM: 0, total: 1 });
  assert.match(report.items[0].message, /plain → rules\/example → plain/);
  const advisory = run();
  assert.equal(advisory.status, 0);
  assert.match(advisory.stdout, /1 CYCLE/);
});

test('deduplicate legacy edges and ignore nested dependency lookalikes', t => {
  const run = catalog(t, {
    '01-one/SKILL.md': `---\n${description}\ndepends_on: ['01-one', '01-one']\n---`,
    'rules/two.md': `---\n${description}\nmetadata:\n  dependsOn: [unknown]\n---`,
  });
  const { stdout } = run('--json');
  const report = JSON.parse(stdout);
  assert.equal(report.findings.HIGH, 1);
  assert.match(report.items.find(item => item.check === 'dependency-DAG').message, /01-one → 01-one/);
});

test('metadata and unresolved edges cannot produce a clean graph', t => {
  const run = catalog(t, {
    'rules/bad.md': '---\ndependsOn: [first]\ndependsOn: [second]\n---',
    'rules/invalid.md': '---\ndepends_on: bad\n---',
    'rules/owner.md': `---\n${description}\ndependsOn: [missing]\n---`,
  });
  const result = run('--ci', '--json');
  assert.equal(result.status, 1);
  const report = JSON.parse(result.stdout);
  assert.equal(report.dagStatus, 'INCOMPLETE');
  assert.equal(report.findings.HIGH, 3);
  assert.ok(report.items.some(item => item.file === 'rules/owner.md' && /missing/.test(item.message)));
});

test('description and wrongly typed eval paths stay advisory', t => {
  const run = catalog(t, {
    '01-one/SKILL.md': '---\ndescription: Brief\n---',
    '01-one/evals': '',
    '01-one/__eval__.json/dummy': '',
    '02-two/SKILL.md': `---\n${description}\ndependsOn: [01-one]\ndepends_on: [02-two]\n---`,
    '02-two/evals/evals.json': '{}',
  });
  const result = run('--ci', '--json');
  assert.equal(result.status, 0);
  const report = JSON.parse(result.stdout);
  assert.equal(report.dagStatus, 'acyclic');
  assert.deepEqual(report.items.map(item => item.check), ['description-template', 'eval-presence']);
});

test('operational failures do not produce empty passing reports', t => {
  const run = catalog(t, {});
  const result = run('--json');
  assert.equal(result.status, 2);
  assert.equal(result.stdout, '');
  assert.match(result.stderr, /No rules or skills found/);
});

test('large CI reports flush fully and shared dependencies stay acyclic', t => {
  const missing = Array.from({ length: 1200 }, (_, index) => 'missing-' + index);
  const run = catalog(t, {
    'rules/alpha.md': `---\n${description}\ndependsOn: [rules/beta, rules/gamma]\n---`,
    'rules/beta.md': `---\n${description}\ndependsOn: [rules/gamma]\n---`,
    'rules/gamma.md': `---\n${description}\ndependsOn: ${JSON.stringify(missing)}\n---`,
  });
  const result = run('--ci', '--json');
  assert.equal(result.status, 1);
  const report = JSON.parse(result.stdout);
  assert.equal(report.dagStatus, 'INCOMPLETE');
  assert.equal(report.items.length, missing.length);
  assert.match(report.items.at(-1).message, /missing-1199/);
});

test('count positive shared cases once per skill and preserve negative-only advisories', t => {
  const run = catalog(t, {
    '01-one/SKILL.md': `---\n${description}\n---`,
    '02-two/SKILL.md': `---\n${description}\n---`,
    'evals/router-routing-cases.json': JSON.stringify({ version: 1, cases: [
      { id: 'a', prompt: 'Choose one', required: ['01-one'], forbidden_trigger_matches: ['02-two'] },
      { id: 'b', prompt: 'Choose one again', required_trigger_matches: ['01-one'] },
    ] }),
  });
  const result = run('--ci', '--json');
  assert.equal(result.status, 0, result.stderr);
  const report = JSON.parse(result.stdout);
  assert.equal(report.sharedRoutingSkills, 1);
  assert.deepEqual(report.items.map(item => item.file), ['02-two/SKILL.md']);
  assert.match(run().stdout, /1 skill.*positive shared routing/i);
});

test('reject malformed shared cases without running code from the audited project', t => {
  const run = catalog(t, {
    'alpha/SKILL.md': `---\n${description}\n---`,
    'bin/eval-skill-router.py': 'raise RuntimeError("Wrong evaluator")',
    'evals/router-routing-cases.json': '{"version":1,"cases":[]}',
  });
  const result = run('--json');
  assert.equal(result.status, 2);
  assert.equal(result.stdout, '');
  assert.doesNotMatch(result.stderr, /Wrong evaluator/);
});

test('a router heading is a rule fallback only, even without YAML', t => {
  const run = catalog(t, {
    'alpha/SKILL.md': '# Title',
    'rules/one.md': '# A useful heading',
    'rules/two.md': '---\npriority: 3\n---\n# Another rule',
    'rules/three.md': '## No level one title',
  });
  const result = run('--json');
  assert.equal(result.status, 0, result.stderr);
  const report = JSON.parse(result.stdout);
  assert.equal(report.ruleHeadingFallbacks, 2);
  assert.deepEqual(report.items.filter(row => row.check === 'description-template').map(row => row.file),
    ['alpha/SKILL.md', 'rules/three.md']);
});
