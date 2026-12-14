import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

const root = join(import.meta.dirname, '..');
const read = path => readFileSync(join(root, path), 'utf8');
const skill = name => read(name + '/SKILL.md');
const brief = skill('02-goal-and-brief');

test('the brief JSON reaches the real page gate for every supported organization', t => {
  const dir = mkdtempSync(join(tmpdir(), 'brief-gate-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const example = brief.match(/^```json\n([\s\S]+?)\n```/m);
  assert.ok(example, 'Provide a runnable _org_type.json');
  const record = JSON.parse(example[1]);
  assert.equal(record.org_type, 'local');
  assert.ok(record.evidence.length > 0);
  const codes = brief.match(/^Supported codes .*$/m)[0];
  writeFileSync(join(dir, '_url_inventory.json'), '[]');
  const seen = new Set();
  for (const [, org_type] of codes.matchAll(/`([a-z]+)`/g)) {
    writeFileSync(join(dir, '_org_type.json'), JSON.stringify({ ...record, org_type }));
    const result = spawnSync(process.execPath, [join(root, '15-site-generation/validate-page-set-completeness.mjs'), '--dir', dir], { encoding: 'utf8' });
    assert.equal(result.status, 1, result.stderr);
    const report = JSON.parse(readFileSync(join(dir, '_route_inventory_gap.json'), 'utf8'));
    assert.equal(report.summary.org_type, org_type);
    assert.ok(report.missing.length);
    seen.add(org_type);
  }
  assert.deepEqual(seen, new Set(['local', 'gov', 'edu', 'saas', 'nonprofit', 'church', 'healthcare', 'legal', 'portfolio']));
});

test('authority, timeout and preference instructions preserve scope', () => {
  for (const file of ['rules/autonomous-engineering.md', 'rules/brian-preferences.md', 'output-styles/emdash-concise.md',
    '01-operating-system/SKILL.md', '02-goal-and-brief/SKILL.md', '04-preference-and-memory/SKILL.md']) {
    assert.doesNotMatch(read(file), /silence = approval|this skill > all|20-superpowers|background-process-watchdog|\/Users\/Apple/i, file);
  }
  assert.match(skill('01-operating-system'), /same handle/);
  assert.match(skill('04-preference-and-memory'), /expectedRevision/);
});

test('architecture gives a usable binding example and distinct consistency guarantees', () => {
  const architecture = skill('05-architecture-and-stack');
  const config = JSON.parse(architecture.match(/^```jsonc\n([\s\S]+?)\n```/m)[1]);
  assert.ok(config.d1_databases[0].database_id);
  assert.ok(!('secrets_required' in config));
  assert.match(architecture, /at least once/i);
  assert.match(architecture, /batch.*transaction/i);
  assert.doesNotMatch(architecture, /50ms paid|no transactions in D1|Queues \(best-effort|5M dim\/index/);
});

test('forms and release guidance separate acceptance from downstream delivery', () => {
  assert.match(skill('24-functional'), /duplicate submission/i);
  assert.match(skill('21-app-foundation'), /retained paths/i);
});

test('trust and mail guidance separate verification from provider assumptions', () => {
  const trust = skill('27-trust-compliance');
  assert.match(trust, /scope.*test date/i);
  assert.doesNotMatch(trust, /ADA Title II .*ready/);
  const integrations = skill('28-cf-integrations-reference');
  assert.match(integrations, /serialized message/i);
  assert.match(integrations, /DKIM.*both headers/);
  assert.doesNotMatch(integrations, /<0\.3%.*automatic pause|2\.6%\+30|global key/i);
});
