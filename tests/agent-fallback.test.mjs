import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const source = fileURLToPath(new URL('../', import.meta.url));
const valid = 'effort: xhigh\nmodel_fallback: sonnet\neffort_fallback: high';

function run(root, ...args) {
  const result = spawnSync('bash', [join(root, 'bin/check-agent-fallback.sh'), ...args], {
    cwd: tmpdir(), encoding: 'utf8', timeout: 12000,
  });
  assert.ifError(result.error);
  return result;
}

function setup(t) {
  const root = mkdtempSync(join(tmpdir(), 'agent fallback '));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'bin/lib'), { recursive: true });
  for (const file of ['check-agent-fallback.sh', 'lib/emit-json.sh', 'lib/agent_metadata.py', 'lib/skill_metadata.py']) {
    copyFileSync(join(source, 'bin', file), join(root, 'bin', file));
  }
  const agents = join(root, 'agents');
  mkdirSync(agents);
  function write(name, fields, body = '') {
    writeFileSync(join(agents, name + '.md'), '---\n' + fields + '\n---\n' + body);
  }
  function audit(exit) {
    const result = run(root, '--json');
    assert.equal(result.status, exit, result.stderr);
    const report = JSON.parse(result.stdout);
    assert.equal(report.summary.exit, exit);
    assert.equal(report.meta.filter, 'default');
    assert.equal(report.meta.git_sha, 'unknown');
    assert.ok(Number.isFinite(Date.parse(report.meta.generated_at)));
    return report;
  }
  return { root, agents, write, audit };
}

test('count bare, quoted, versioned and aliased Opus profiles while ignoring body examples', t => {
  const { root, agents, write, audit } = setup(t);
  write('plain', 'model: opus\n' + valid);
  write('single', "model: 'opus' # local tier\n" + valid);
  write('double', 'model: "opus"\n' + valid);
  write('version', 'model: claude-opus-4-7\neffort: high\nfallback_model: claude-sonnet-4-6\nfallback_effort: high');
  write('context', 'model: claude-opus-4-8[1m]\n' + valid);
  write('other', 'model: sonnet', 'model: opus');
  symlinkSync('single.md', join(agents, 'alias.md'));
  const report = audit(0);
  assert.equal(report.summary.compliant, 6);
  assert.deepEqual(report.drift, []);
  const human = run(root);
  assert.equal(human.status, 0);
  assert.equal(human.stdout, '');
  assert.match(human.stderr, /6 compliant/);
});

test('report every invalid field and preserve escaped names in JSON', t => {
  const { write, audit } = setup(t);
  write('missing"', "model: 'opus'", valid);
  write('empty', 'model: opus\neffort: []\nmodel_fallback: ""\neffort_fallback:');
  write('wrong', 'model: opus\neffort: invalid\nmodel_fallback: opus\neffort_fallback: -1');
  write('ambiguous', 'model: opus\n' + valid + '\nfallback_model: haiku');
  const report = audit(1);
  assert.equal(report.summary.non_compliant, 4);
  assert.deepEqual(report.drift.map(entry => entry.agent), ['ambiguous', 'empty', 'missing"', 'wrong']);
  assert.equal(report.drift[0].missing, 'model_fallback');
  for (const entry of report.drift.slice(1)) assert.equal(entry.missing, 'effort model_fallback effort_fallback');
});

test('broken, duplicate, untrusted and empty inputs cannot pass', t => {
  const { root, agents, write, audit } = setup(t);
  assert.ok(audit(1).drift.length);
  write('duplicate', 'model: opus\nmodel: haiku');
  write('malformed', 'model: [');
  write('bad-type', 'model: []');
  write('missing-model', 'description: text');
  writeFileSync(join(root, 'outside.md'), '---\nmodel: sonnet\n---\n');
  symlinkSync('../outside.md', join(agents, 'outside.md'));
  symlinkSync('missing.md', join(agents, 'dangling.md'));
  assert.equal(audit(1).summary.non_compliant, 6);
  assert.equal(run(root, '--unknown').status, 2);
});

test('the real fallback count matches the full routing inventory', () => {
  const result = run(source, '--json');
  assert.equal(result.status, 0, result.stdout + result.stderr);
  const inventory = readFileSync(join(source, 'rules/model-routing.md'), 'utf8').split('## Agent routing')[1];
  const names = inventory.split('- **Opus** — ')[1].split('\n')[0].split(', ');
  assert.ok(names.includes('meta-orchestrator'));
  // npm excludes symlinks. A checkout must include the tracked meta-orchestrator alias.
  const packaged = !existsSync(join(source, '.git')) && !existsSync(join(source, 'agents/meta-orchestrator.md'));
  const expected = packaged ? names.filter(name => name !== 'meta-orchestrator') : names;
  for (const name of expected) assert.ok(existsSync(join(source, 'agents', name + '.md')), name);
  assert.equal(JSON.parse(result.stdout).summary.compliant, expected.length);
});
