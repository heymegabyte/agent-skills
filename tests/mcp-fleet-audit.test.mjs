import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, readFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../bin/audit-mcp-fleet.mjs', import.meta.url));
const base = 'sample-mcp';
const twin = 'sample-hardened-mcp';
const entry = (name, evals = 0) => ({ name, evals });
const suite = (server, id) => ({ server, tests: [{ id, tool: 'sample' }] });

function project(t, names = [base]) {
  const root = mkdtempSync(join(tmpdir(), 'fleet audit '));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const write = (name, value) => {
    const path = join(root, 'mcp-servers', name);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, typeof value === 'string' ? value : JSON.stringify(value));
  };
  for (const name of names) write(name + '/mcp-server/src/index.ts', 'export {};');
  const registry = servers => write('_registry.json', { count: servers.length, servers });
  registry(names.map(name => entry(name)));
  const cli = (...flags) => {
    const result = spawnSync(process.execPath, [script, '--root', root, ...flags], {
      cwd: root, env: { HOME: root }, encoding: 'utf8', timeout: 10000, maxBuffer: 4 * 1024 * 1024,
    });
    assert.ifError(result.error);
    return result;
  };
  const report = (...flags) => {
    const { status, stdout, stderr } = cli('--json', ...flags);
    assert.equal(stderr, '');
    return { status, ...JSON.parse(stdout) };
  };
  return { cli, report, write, registry, root };
}

test('uses only the generated local inventory and reports both kinds of twins', t => {
  const { report, write } = project(t, [base, twin, 'other-hardened-mcp']);
  write('../.claude/mcp-registry.json', 'broken');
  write('notes/readme.md', 'not a server');
  const { summary, status } = report('--ci');
  assert.equal(status, 1);
  assert.equal(summary.servers_on_disk, 3);
  assert.equal(summary.checks.registry_consistency, 0);
  assert.deepEqual(summary.archival_candidates, [base]);
  assert.deepEqual(summary.hardened_without_base, ['other-hardened-mcp']);
  assert.deepEqual(summary.findings_by_confidence, { HIGH: 2, MEDIUM: 2, LOW: 1 });
});

test('counts distinct suites and cases separately and keeps medium findings advisory', t => {
  const { registry, write, report } = project(t);
  registry([entry(base, 1)]);
  write(base + '/evals/one.json', { server: base, tests: ['a', 'b', 'c'].map(id => suite(base, id).tests[0]) });
  const { summary, status } = report('--ci');
  assert.equal(status, 0);
  assert.equal(summary.eval_counts[base], 1);
  assert.equal(summary.eval_cases[base], 3);
  assert.deepEqual(summary.low_eval_servers, [base]);
});

test('malformed, misattributed or duplicate suites cannot inflate coverage', t => {
  const { write, registry, report, cli } = project(t);
  registry([entry(base, 5)]);
  for (const [i, data] of [suite(base, 'a'), suite(base, 'a'), suite(twin, 'other'), {}, '{'].entries())
    write(base + '/evals/' + i + '.json', data);
  const { summary, status, findings } = report('--ci');
  assert.equal(status, 1);
  assert.equal(summary.eval_counts[base], 1);
  assert.equal(findings.filter(f => f.kind === 'invalid-eval-suite').length, 4);
  assert.match(cli().stdout, /invalid-eval-suite/);
});

test('registry errors stay structured without echoing malformed input', t => {
  const { write, report, registry } = project(t);
  for (const bad of ['unprintable', null, { servers: [null] }, { count: 0, servers: [entry(base)] }]) {
    write('_registry.json', bad);
    const result = report('--ci');
    assert.equal(result.status, 1);
    assert.ok(result.findings.some(f => f.confidence === 'HIGH'));
    assert.doesNotMatch(JSON.stringify(result), /unprintable/);
  }
  registry([entry(base), entry(base)]);
  assert.equal(report('--ci').status, 1);
  registry([entry(twin)]);
  assert.deepEqual(report().findings.slice(0, 2).map(f => f.kind), ['unregistered-server', 'orphaned-registry-entry']);
  registry([entry(base, 5)]);
  assert.equal(report('--ci').status, 1);
});

test('limits response advice to the relevant block and ignores test text', t => {
  const { write, report } = project(t);
  const dir = base + '/mcp-server/src/';
  write(dir + 'index.ts', [
    'throw Error("do not execute this server");',
    'async function guarded(){ const res = await fetch(url); if (!res.ok) throw Error(); return {content: []}; }',
    'async function missing(){ const res = await fetch(url); // res.ok',
    '  return {',
    '    content: []',
    '  }; }',
    'function local(){ return {content: []}; }',
    '// return {content: []}',
  ].join('\n'));
  write(dir + 'ignored.test.ts', 'broken; return { content: [] };');
  const advisory = report().findings.filter(f => f.kind === 'missing-is-error-guard');
  assert.equal(advisory.length, 1);
  assert.match(advisory[0].detail, /index\.ts:4\b/);
  assert.doesNotMatch(advisory[0].detail, /ignored/);
  write(dir + 'index.ts', 'const = ;');
  assert.equal(report('--ci').status, 1);
});

test('large high-confidence reports drain and invalid invocations fail', t => {
  const { report, cli, registry } = project(t);
  registry(Array.from({ length: 3000 }, (_, i) => entry('other-' + i + '-mcp')));
  const { status, findings } = report('--ci');
  assert.equal(status, 1);
  assert.equal(findings.filter(f => f.kind === 'orphaned-registry-entry').length, 3000);
  assert.notEqual(cli('--typo').status, 0);
});

test('empty fleets report a structured failure', t => {
  const { report } = project(t, []);
  const { status, summary } = report();
  assert.equal(status, 1);
  assert.match(summary.error, /No server/);
});

test('three valid suites satisfy the file target and nested fixtures are excluded', t => {
  const { report, registry, write } = project(t);
  registry([entry(base, 3)]);
  for (const id of ['a', 'b', 'c']) write(base + '/evals/' + id + '.json', suite(base, id));
  write(base + '/evals/support/fixture.json', {});
  const { summary, findings, status } = report('--ci');
  assert.equal(status, 0);
  assert.deepEqual(findings, []);
  assert.equal(summary.eval_files[base], 3);
  assert.equal(summary.eval_cases[base], 3);
});

test('unreadable evals differ from missing suites and absent sources fail CI', t => {
  const { report, write } = project(t);
  write(base + '/evals', 'file');
  write('absent-mcp/readme.md', 'incomplete');
  const { summary, status, findings } = report('--ci');
  assert.equal(status, 1);
  assert.equal(summary.eval_cases[base], null);
  assert.deepEqual(summary.low_eval_servers, ['absent-mcp']);
  assert.ok(findings.some(f => f.server === base && f.kind === 'unreadable-evals'));
  assert.ok(findings.some(f => f.server === 'absent-mcp' && f.kind === 'incomplete-source'));
});

test('reviewed variants need current registry, source and separate suites', t => {
  const { root, report, registry, write, cli } = project(t, []);
  const names = ['openai-mcp', 'openai-hardened-mcp'];
  const dir = new URL('../mcp-servers/', import.meta.url);
  const rows = JSON.parse(readFileSync(new URL('_registry.json', dir), 'utf8')).servers
    .filter(row => names.includes(row.name));
  for (const name of names) {
    const files = ['mcp-server/src', 'evals'];
    if (name === 'openai-hardened-mcp') files.push('.mcp-prune-rules.json');
    for (const sub of files) {
      cpSync(new URL(name + '/' + sub, dir), join(root, 'mcp-servers', name, sub), { recursive: true });
    }
  }
  registry(rows);
  const good = report('--ci');
  assert.equal(good.status, 0);
  assert.deepEqual(good.summary.retained_pairs, [{ base: names[0], canonical: names[1], tools: 12 }]);
  assert.deepEqual(good.summary.archival_candidates, []);
  assert.match(cli().stdout, /openai-mcp.*openai-hardened-mcp/);
  for (const change of [{ toolNamesSha256: '0'.repeat(64) }, { supersedes: null }, { canonical: false }]) {
    registry(rows.map(row => row.name === names[1] ? { ...row, ...change } : row));
    const bad = report('--ci');
    assert.equal(bad.status, 1);
    assert.deepEqual(bad.summary.archival_candidates, [names[0]]);
    assert.deepEqual(bad.summary.retained_pairs, []);
  }
  registry(rows);
  write(names[0] + '/evals/extra.json', {});
  assert.deepEqual(report('--ci').summary.retained_pairs, []);
  rmSync(join(root, 'mcp-servers', names[0], 'evals/extra.json'));
  write(names[0] + '/mcp-server/src/index.ts', 'export {};');
  const drift = report('--ci');
  assert.equal(drift.status, 1);
  assert.ok(drift.findings.some(item => item.kind === 'variant-drift'));
});

test('losing one reviewed target fails even after registry regeneration', t => {
  const { report } = project(t, ['github-mcp']);
  const result = report('--ci');
  assert.equal(result.status, 1);
  assert.ok(result.findings.some(item => item.kind === 'incomplete-reviewed-pair'));
});
