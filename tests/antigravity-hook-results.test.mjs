import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../bin/antigravity-hook.mjs', import.meta.url));
const stop = { hookEventName: 'Stop', terminationReason: 'NO_TOOL_CALL' };
const read = { hookEventName: 'PreToolUse', toolCall: { name: 'read_file', args: {} } };

function fixture(t, required = '2') {
  const home = mkdtempSync(join(tmpdir(), 'hook fixture '));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const work = join(home, 'work');
  mkdirSync(work);
  const env = {
    HOME: home, PATH: '/usr/bin:/bin', GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1',
    ANTIGRAVITY_REQUIRED_STOP_EMISSIONS: required,
  };
  function invoke(command, args, input) {
    const result = spawnSync(command, args, { input, env, cwd: home, encoding: 'utf8', timeout: 5000 });
    assert.ifError(result.error);
    assert.equal(result.status, 0, result.stderr);
    return result.stdout;
  }
  invoke('git', ['init', '--quiet', '--template=', work]);
  const state = join(work, '.git', '.antigravity_stop_emissions.json');
  function run(payload, ...args) {
    const input = typeof payload === 'string' ? payload : JSON.stringify({ workspacePaths: [work], ...payload });
    return JSON.parse(invoke(process.execPath, [script, ...args], input));
  }
  return { home, work, state, run };
}

test('native events and explicit aliases share the clean stop sequence', t => {
  const { state, run } = fixture(t);
  assert.equal(run(stop).decision, 'continue');
  assert.match(run(stop, 'stop').reason, /held/);
  assert.deepEqual(run({ hookEventName: 'PostToolUse' }), {});
  assert.deepEqual(run({ hookEventName: 'PreInvocation' }), {});
  assert.match(run(stop).reason, /held/);
  assert.equal(run(read, 'pre-tool').decision, 'allow');
  assert.equal(run(stop).decision, 'stop');
  assert.equal(existsSync(state), false);
});

test('malformed and unnamed calls cannot count as verification', t => {
  const { run, state } = fixture(t);
  run(stop, 'stop');
  const before = readFileSync(state, 'utf8');
  for (const input of ['null', '[1]', '{', {}, { toolCall: { name: '  ' } }]) {
    assert.deepEqual(run(input, 'pre-tool'), {});
  }
  assert.equal(readFileSync(state, 'utf8'), before);
  assert.equal(run({ toolCall: { name: 'manage_subagents', args: { Action: 'kill_all' } } }).decision, 'deny');
  assert.match(run(stop, 'stop').reason, /held/);
});

test('a new tool cannot refresh invalid, expired or future stop counts', t => {
  const { state, run } = fixture(t, 'invalid');
  for (const [count, updatedAt] of [[2, 1], [2, Date.now() + 60000], [2.5, Date.now()]]) {
    writeFileSync(state, JSON.stringify({ count, updatedAt, toolCallsSinceLastStop: 0 }));
    run(read, 'pre-tool');
    assert.match(run(stop, 'stop').reason, /Emission 1\/3/);
  }
  run(read);
  assert.match(run(stop).reason, /Emission 2\/3/);
  run(read);
  assert.equal(run(stop).decision, 'stop');
});

test('conversation boundaries isolate tool calls and one-shot reports', t => {
  const { run } = fixture(t);
  const first = { ...stop, conversationId: 'first' };
  const other = { ...stop, conversationId: 'other' };
  assert.equal(run(first, 'stop').decision, 'continue');
  run({ ...read, conversationId: 'other' }, 'pre-tool');
  assert.match(run(first, 'stop').reason, /held/);
  run({ ...read, conversationId: 'other', toolCall: { name: 'send_message' } });
  assert.match(run(first).reason, /held/);
  assert.equal(run(other).decision, 'stop');
  assert.equal(run(other).decision, 'continue');
});

test('status ignores only exact transient paths and detects neighboring changes', t => {
  const { work, run } = fixture(t, '1');
  mkdirSync(join(work, '.agents'));
  const heartbeat = join(work, '.agents/cluster-daemon-heartbeat.json');
  writeFileSync(heartbeat, '{}');
  assert.equal(run(stop, 'stop').decision, 'stop');
  writeFileSync(heartbeat + '.ts', '');
  assert.match(run(stop, 'stop').reason, /1 modified/);
});

test('relative gitfiles resolve from the checkout and interruptions clear progress', t => {
  const { work, state, run } = fixture(t);
  const linked = join(work, '..', 'linked');
  mkdirSync(linked);
  writeFileSync(join(linked, '.git'), 'gitdir: ../work/.git\n');
  const event = { ...stop, workspacePaths: [linked] };
  assert.equal(run(event, 'stop').decision, 'continue');
  assert.equal(existsSync(state), true);
  assert.equal(run({ ...event, terminationReason: 'USER_CANCELED' }, 'stop').decision, 'stop');
  assert.equal(existsSync(state), false);
});

test('relative checklist edits consume only same-conversation implementation evidence', t => {
  const { work, run } = fixture(t);
  const path = 'openspec/changes/example/tasks.md';
  mkdirSync(join(work, 'openspec/changes/example'), { recursive: true });
  writeFileSync(join(work, path), '- [ ] Verify\n');
  const write = (conversationId, Path) => run({
    hookEventName: 'PreToolUse', conversationId,
    toolCall: { name: 'write_file', args: { Path, Content: '- [x] Verify\n' } },
  });
  assert.equal(write('first', 'packages/sample/index.ts').decision, 'allow');
  assert.equal(write('other', path).decision, 'deny');
  assert.equal(write('first', path).decision, 'allow');
  assert.equal(write('first', path).decision, 'deny');
});
