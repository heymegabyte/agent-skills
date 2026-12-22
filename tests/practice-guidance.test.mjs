import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const rule = name => read('rules/' + name + '.md');

function directory(t) {
  const path = mkdtempSync(join(tmpdir(), 'practice example '));
  t.after(() => rmSync(path, { recursive: true, force: true }));
  return path;
}

test('optional styling preserves machine stdout with and without a helper', t => {
  const home = directory(t);
  const example = rule('terminal-styling').match(/^```bash\n([\s\S]*?)\n```/m)?.[1];
  assert.ok(example);
  for (const setup of ['', 'emdash_info() { printf "styled %s\\n" "$1"; }']) {
    const run = spawnSync('bash', ['--noprofile', '--norc', '-c',
      [setup, example, 'reportStatus "dry run"', 'printf "%s\\n" 42'].join('\n')],
    { env: { HOME: home, PATH: '/usr/bin:/bin' }, encoding: 'utf8', timeout: 3000 });
    assert.equal(run.status, 0, run.stderr);
    assert.equal(run.stdout, '42\n');
    assert.equal(run.stderr, (setup ? 'styled ' : '') + 'dry run\n');
  }
  assert.match(rule('terminal-styling'), /emdash_confirm.*noninteractive/i);
});

test('the feature example isolates tenant reads and preserves service failures', async t => {
  const example = read('reference/inverted-abstraction-pyramid.md').match(/^```ts\n([\s\S]*?)\n```/m)?.[1];
  assert.ok(example);
  const path = join(directory(t), 'lookup.mts');
  writeFileSync(path, example);
  const { readProject } = await import(pathToFileURL(path).href);
  const actor = { tenant: 'west', canRead: true };
  const calls = [];
  const lookup = async (...args) => {
    calls.push(args);
    return { id: 'p1', tenant: 'west', title: 'Public title', privateNote: 'private' };
  };
  assert.deepEqual(await readProject(null, 'p1', lookup), { status: 401 });
  assert.deepEqual(await readProject({ ...actor, canRead: false }, 'p1', lookup), { status: 403 });
  assert.equal(calls.length, 0);
  assert.deepEqual(await readProject(actor, 'p1', lookup), { status: 200, title: 'Public title' });
  assert.deepEqual(calls, [['west', 'p1']]);
  assert.deepEqual(await readProject({ ...actor, tenant: 'east' }, 'p1', lookup), { status: 404 });
  assert.deepEqual(await readProject(actor, 'p2', lookup), { status: 404 });
  assert.deepEqual(await readProject(actor, 'p1', async () => null), { status: 404 });
  const failure = new Error('store unavailable');
  await assert.rejects(readProject(actor, 'p1', async () => { throw failure; }), failure);
});

test('review and release rules preserve evidence boundaries', () => {
  assert.match(rule('ai-seniority'), /branch protection/i);
  assert.match(rule('solo-builder-doctrine'), /rollback.*data/i);
  assert.match(rule('root-cause-validator-findings'), /negative control/i);
  assert.doesNotMatch(rule('micro-test-instruction-wording'), /20-superpowers|Raw API call/);
  assert.match(rule('dual-reader-artifacts'), /stdout.*stderr/i);
});
