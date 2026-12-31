import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import test from 'node:test';

const file = path => new URL('../' + path, import.meta.url);
const read = path => readFileSync(file(path), 'utf8');
const build = read('06-build-and-slice-loop/SKILL.md');
const quality = read('07-quality-and-verification/SKILL.md');
const release = read('08-deploy-and-runtime-verification/SKILL.md');
const performance = read('25-quality-performance/SKILL.md');
const platform = read('26-platform-delivery/SKILL.md');

test('each named submodule exists and obsolete reading lists stay retired', () => {
  for (const folder of ['06-build-and-slice-loop', '07-quality-and-verification', '08-deploy-and-runtime-verification']) {
    const source = read(folder + '/SKILL.md');
    const entries = source.match(/^submodules:\n((?:  - .+\n)+)/m)[1].trim().split('\n');
    assert.ok(entries.length);
    for (const line of entries) assert.ok(statSync(file(folder + '/' + line.trim().slice(2))).isFile(), line);
    assert.doesNotMatch(source, /^## See submodules:/m);
  }
});

test('the slice checklist orders verification, publication and proof', () => {
  const loop = build.split('## Build loop')[1].split('\n## ')[0];
  const steps = [...loop.matchAll(/^\d+\. \*\*([^*]+)\*\*/gm)].map(match => match[1]);
  let index = -1;
  for (const label of ['Write failing test', 'Verify', 'Commit + push', 'Deploy', 'Purge', 'Prod E2E']) {
    assert.ok(steps.indexOf(label) > index, label);
    index = steps.indexOf(label);
  }
  assert.match(build, /enabled=0.*rollout_percent=0.*experimental/);
  assert.match(loop, /release lease/);
});

test('both release paths check scope and separate code rollback from recovery', () => {
  for (const doc of [release, platform]) {
    assert.match(doc, /release lease/);
    assert.match(doc, /non-inheritable/);
    assert.match(doc, /separate authorization/);
    assert.doesNotMatch(doc, /R2 object versioning|bucket versioning enabled|atomic with auto-rollback|MUST pass .--env production/);
  }
  assert.match(release, /7 days.*Free.*30 days.*Paid/);
  assert.doesNotMatch(release, /CLOUDFLARE_API_KEY|\/Users\/|two-way mirror|p99 error|in <30s/i);
});

test('the interaction ceiling allows the boundary and distinguishes the target', () => {
  for (const doc of [read('_kernel/standards.md'), quality, performance]) {
    const line = doc.split('\n').find(row => row.includes('INP') && row.includes('100'));
    assert.match(line, /target ≤100\s?ms.*ceiling ≤200\s?ms/i);
    assert.doesNotMatch(doc, /≤200ms = fail|softNavs:true/);
    assert.match(doc, /75th percentile/);
  }
});

test('release evidence separates fixtures from production and handles skipped work', () => {
  for (const doc of [quality, performance]) {
    assert.match(doc, /synthetic tenant/i);
    assert.match(doc, /skipped.*unverified/i);
    assert.match(doc, /negative control/i);
    assert.doesNotMatch(doc, /serial \+ stateful|random snapshot sampling|browser mode default/);
  }
});

test('staged work stays open through activation and real use across clients', () => {
  for (const path of ['AGENTS.md', 'CLAUDE.md', 'GEMINI.md',
    '01-operating-system/SKILL.md', '06-build-and-slice-loop/SKILL.md',
    '07-quality-and-verification/SKILL.md', '08-deploy-and-runtime-verification/SKILL.md',
    '26-platform-delivery/SKILL.md', 'rules/production-delivery-closure.md',
    'rules/intent-complete-delivery.md']) {
    const text = read(path);
    assert.equal(text.split('Staged work remains open').length, 2, path);
    for (const phrase of ['real consumer', 'independent work', 'authorized', 'recovery']) {
      assert.ok(text.includes(phrase), path + ' missing ' + phrase);
    }
  }
});
