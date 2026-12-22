import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';

const root = join(import.meta.dirname, '..');
const hook = join(root, 'hooks/openspec-ownership-session-start.sh');
function fixture(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'session changes '));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const changes = join(cwd, 'openspec/changes');
  mkdirSync(changes, { recursive: true });
  const cli = join(cwd, 'openspec-cli');
  mkdirSync(cli);
  writeFileSync(join(cli, 'openspec'), `#!/usr/bin/env node
if (process.argv.slice(2).join(' ') !== 'list --json') process.exit(1);
process.stdout.write(process.env.LIST);
if (process.env.FAIL) { console.error('private-diagnostic'); process.exit(1); }
if (process.env.STALL) setTimeout(() => {}, 20000);
`, { mode: 0o755 });
  function run(list, overrides = {}) {
    const env = {
      HOME: cwd, PATH: [cli, dirname(process.execPath), '/usr/bin', '/bin'].join(':'),
      CLAUDE_PLUGIN_ROOT: root, LIST: typeof list === 'string' ? list : JSON.stringify(list), ...overrides,
    };
    return execFileSync('/bin/sh', [hook], { cwd, env, encoding: 'utf8', timeout: 9500 });
  }
  function claim(changeId, owner) {
    const dir = join(changes, changeId);
    mkdirSync(dir);
    writeFileSync(join(dir, 'owner.json'), JSON.stringify({ changeId, owner, state: 'active', note: 'private-note' }));
  }
  return { run, claim, changes };
}
const item = name => ({ name, completedTasks: 1, totalTasks: 3 });

test('retain first change and names containing tool substrings', t => {
  const { run } = fixture(t);
  const input = { changes: [item('fix-promise-handling'), item('support-shorthands')] };
  const output = run(input);
  assert.match(output, /fix-promise-handling\s+1\/3/);
  assert.match(output, /support-shorthands\s+1\/3/);
  assert.equal(run(input), output);
});

test('empty, failed and malformed inventories stay distinct and preserve independent claims', t => {
  const { run, claim } = fixture(t);
  claim('other', 'agent-one');
  assert.match(run({ changes: [] }), /No active changes/);
  for (const output of [run('private-invalid'), run({}), run({ changes: [] }, { FAIL: 'yes' })]) {
    assert.match(output, /Change listing unavailable/);
    assert.match(output, /other\tagent-one\tactive/);
    assert.doesNotMatch(output, /private-|No active changes/);
  }
});

test('bound large reports and prioritize unfinished work without disclosing malformed fields', t => {
  const { run, claim } = fixture(t);
  const changes = Array.from({ length: 60 }, (_, i) => ({ ...item('done-' + i), completedTasks: 3 }));
  for (let i = 0; i < 50; i++) claim('change-' + i, 'owner-' + i);
  claim('bad', 'owner\nprivate-instruction');
  const output = run({ changes: [...changes, item('urgent'), item('private-instruction\n'), item('x'.repeat(300))] });
  assert.match(output, /urgent\s+1\/3/);
  assert.equal(output.match(/omitted/g)?.length, 2);
  assert.doesNotMatch(output, /private-|x{150}/);
  assert.ok(Buffer.byteLength(output) < 9000);
});

test('do not list changes through a linked workspace directory', t => {
  const { run, changes } = fixture(t);
  rmSync(changes, { recursive: true });
  symlinkSync(tmpdir(), changes);
  const output = run({ changes: [item('outside')] });
  assert.match(output, /OpenSpec change-ownership invariant/);
  assert.doesNotMatch(output, /outside|Active OpenSpec changes/);
});

test('a stalled CLI leaves time for the ownership check', t => {
  const { run, claim } = fixture(t);
  claim('local', 'agent-two');
  const output = run({ changes: [] }, { STALL: 'yes' });
  assert.match(output, /Change listing unavailable .*timed out/);
  assert.match(output, /local\tagent-two\tactive/);
});

test('missing project and unavailable ownership do not mask the change list', t => {
  const { run, claim, changes } = fixture(t);
  claim('broken', '');
  const output = run({ changes: [{ name: 'planning', completedTasks: 0, totalTasks: 0 }] });
  assert.match(output, /planning\s+no tasks/);
  assert.match(output, /Ownership listing unavailable/);
  assert.doesNotMatch(output, /No owned changes|owner.json/);
  rmSync(changes, { recursive: true });
  const outside = run({ changes: [item('unexpected')] });
  assert.doesNotMatch(outside, /unexpected|Active OpenSpec changes|Claimed changes/);
});

test('enforce byte limits independently of row limits', t => {
  const { run, claim } = fixture(t);
  const changes = [];
  for (let i = 0; i < 38; i++) {
    const name = 'change-' + i + '-' + 'x'.repeat(110);
    claim(name, 'a'.repeat(125));
    changes.push(item(name));
  }
  const output = run({ changes });
  assert.equal(output.match(/omitted \(0 invalid or unsupported\)/g)?.length, 2);
  assert.ok(Buffer.byteLength(output) < 9000);
});
