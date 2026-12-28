import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

function fixture(t, children) {
  const root = mkdtempSync(join(tmpdir(), 'dashboard # '));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const tmp = join(root, 'output');
  mkdirSync(tmp);
  const script = join(root, 'audit-all.mjs');
  copyFileSync(new URL('../bin/audit-all.mjs', import.meta.url), script);
  for (const [name, code] of Object.entries(children)) {
    const file = name === 'skill-health-report' ? name : 'audit-' + name;
    const body = typeof code === 'string' ? code : 'console.log(JSON.stringify(' + JSON.stringify(code) + '))';
    writeFileSync(join(root, file + '.mjs'), body);
  }
  return (...args) => {
    const result = spawnSync(process.execPath, [script, '--ci', ...args], {
      encoding: 'utf8', env: { ...process.env, TMPDIR: tmp, TMP: tmp, TEMP: tmp },
    });
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(readdirSync(tmp), []);
    return result.stdout;
  };
}

const high = { confidence: 'HIGH' };
const medium = { confidence: 'MEDIUM' };
const low = { confidence: 'LOW' };

test('dashboard accounts for each producer and preserves confidence', t => {
  const run = fixture(t, {
    'crosslink-graph': { isolated: ['one'] },
    'mcp-fleet': { summary: { findings_by_confidence: { HIGH: 0, MEDIUM: 0, LOW: 1 } }, findings: [low] },
    'rule-metadata': { summary: { flagged: 1 }, findings: [medium] },
    'skill-authoring': { findings: { total: 1, HIGH: 1, MEDIUM: 0 }, items: [{ severity: 'HIGH' }] },
    'skill-health-report': { reviewCandidates: ['one'] },
    contradictions: { totalCandidates: 2, candidates: [high, medium] },
    'near-duplicates': { summary: { candidateCount: 1 }, pairs: [{}] },
    'trigger-collisions': { summary: { collisionCount: 1, highCollisions: 1 }, collisions: [high] },
    'skill-discoverability': { summary: { flagged: 1 }, findings: [high] },
    'path-scope': { summary: { overScoped: 1 }, findings: [medium] },
    'dead-paths': { summary: { dead: 1 }, findings: [high] },
    'always-load-budget': { tier1: { tokens: 3, budget: 2, over: true }, eligible: { tokens: 4, budget: 4, over: false } },
  });
  const { rows, totals, totalsBasis } = JSON.parse(run('--json'));
  assert.equal(totalsBasis, 'mixed');
  assert.deepEqual(rows.map(row => row.ratingBasis), [
    'review', 'confidence', 'confidence', 'severity', 'review', 'confidence',
    'review', 'confidence', 'confidence', 'confidence', 'confidence', 'budget',
  ]);
  assert.equal(rows.length, 12);
  assert.ok(rows.every(r => r.status === 'ok' && r.total === r.high + r.medium + r.low));
  assert.deepEqual(totals, { total: 13, high: 6, medium: 6, low: 1 });
  const output = run();
  assert.match(output, /trigger-collisions.*H:1.*confidence/);
  assert.match(output, /TOTAL.*mixed/);
  assert.match(output, /contradictions\s+:\s+2 findings \(H:1 M:1 L:0\)/);
});

test('failed, inconsistent, missing and malformed children stay skipped', t => {
  const run = fixture(t, {
    'crosslink-graph': 'console.log(JSON.stringify({isolated:[]})); process.exitCode = 1',
    'mcp-fleet': 'console.log("garbage")',
    'rule-metadata': { summary: { flagged: 0 }, findings: [medium] },
    'skill-authoring': 'console.log("null")',
    'skill-health-report': 'process.kill(process.pid, "SIGTERM")',
    contradictions: { totalCandidates: 1, candidates: [{ confidence: 'unknown' }] },
    'near-duplicates': { summary: { candidateCount: '1' }, pairs: [{}] },
    'trigger-collisions': { summary: { collisionCount: 1, highCollisions: 3 }, collisions: [high] },
    'skill-discoverability': { summary: { flagged: 0 }, findings: [] },
    'dead-paths': { summary: { dead: 1 }, findings: [{ ...high, text: 'a'.repeat(250000) }] },
    'always-load-budget': { tier1: { over: 'yes' }, eligible: {} },
  });
  const { rows, totals } = JSON.parse(run('--json'));
  assert.deepEqual(rows.filter(r => r.status === 'ok').map(r => r.name), ['skill-discoverability', 'dead-paths']);
  assert.ok(rows.filter(r => r.status === 'skipped').every(r => r.ratingBasis && r.skipReason && !r.total));
  assert.deepEqual(totals, { total: 1, high: 1, medium: 0, low: 0 });
  assert.match(run(), /skipped:/);
});
