import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

const root = join(import.meta.dirname, '..');
const json = (file) => JSON.parse(readFileSync(join(root, file), 'utf8'));
const monitors = json('monitors/monitors.json');

test('native monitor array matches plugin skills, legacy watch and both release lists', () => {
  assert.ok(Array.isArray(monitors));
  const skills = json('.claude-plugin/plugin.json').skills.map(
    (path) =>
      readFileSync(join(root, path, 'SKILL.md'), 'utf8').match(/^name: ["']?([^"'\s]+)/m)[1],
  );
  assert.deepEqual(monitors.map((m) => m.name).sort(), [
    'gh-run-watch',
    'test-watch',
    'vite-dev',
    'wrangler-logs',
    'wrangler-tail',
  ]);
  for (const entry of monitors) {
    assert.deepEqual(Object.keys(entry).sort(), ['command', 'description', 'name', 'when']);
    assert.ok(entry.description.trim());
    assert.ok(skills.some((name) => entry.when === 'on-skill-invoke:' + name));
    assert.equal(entry.command, 'node "${CLAUDE_PLUGIN_ROOT}/monitors/watch.mjs" ' + entry.name);
  }
  assert.deepEqual(
    json('.claude-plugin/monitors.json'),
    monitors.filter((m) => m.name === 'test-watch'),
  );
  for (const list of [json('package.json').files, json('jsr.json').publish.include]) {
    for (const file of ['monitors/monitors.json', 'monitors/watch.mjs', 'monitors/README.md'])
      assert.ok(list.includes(file), file);
  }
});

function fixture(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'monitor project '));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const bin = join(cwd, 'node_modules/.bin');
  mkdirSync(bin, { recursive: true });
  for (const tool of ['vite', 'vitest', 'wrangler', 'gh', 'tail']) {
    writeFileSync(
      join(bin, tool),
      `#!/bin/sh
printf '%s\\n' "$*" >> calls
case "$*" in
  "run view "*) printf '%s' "$VIEW"; exit 0 ;;
esac
for i in $(seq 1 "$COUNT"); do printf 'ERROR private-marker\\n'; done
printf 'private-marker\\n' >&2
exit "$RESULT"
`,
      { mode: 0o755 },
    );
  }
  function run(name, env = {}) {
    const entry = monitors.find((m) => m.name === name);
    const result = spawnSync('/bin/sh', ['-c', entry.command], {
      cwd,
      encoding: 'utf8',
      timeout: 8000,
      env: {
        COUNT: '1',
        RESULT: '0',
        PATH: bin + ':' + process.env.PATH,
        CLAUDE_PLUGIN_ROOT: root,
        EMDASH_MONITOR: name,
        EMDASH_MONITOR_ROOT: cwd,
        ...env,
      },
    });
    assert.ifError(result.error);
    assert.doesNotMatch(result.stdout + result.stderr, /private-marker/);
    return result;
  }
  return { cwd, run, calls: () => readFileSync(join(cwd, 'calls'), 'utf8') };
}

test('inactive and wrong-project monitors do nothing', (t) => {
  const { run, calls } = fixture(t);
  for (const { name } of monitors) {
    assert.equal(run(name, { EMDASH_MONITOR: '' }).status, 0);
    assert.equal(run(name, { EMDASH_MONITOR_ROOT: root }).status, 0);
  }
  assert.throws(calls, { code: 'ENOENT' });
});

test('local and Worker commands keep diagnostics bounded and targets literal', (t) => {
  const { run, cwd, calls } = fixture(t);
  const log = join(cwd, 'worker dev.log');
  writeFileSync(log, '');
  for (const name of ['vite-dev', 'test-watch', 'wrangler-tail', 'wrangler-logs']) {
    const result = run(name, { EMDASH_WORKER: 'sample-worker', EMDASH_LOG: log });
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /error/i);
    assert.ok(result.stdout.trim().split('\n').length === 1);
  }
  assert.match(calls(), /tail sample-worker --format pretty/);
  assert.ok(calls().includes(log));
  assert.match(calls(), /--watch/);
  assert.match(calls(), /--strictPort/);
  assert.equal(run('vite-dev', { RESULT: '7' }).status, 2);
  const flood = run('vite-dev', { COUNT: '300' });
  assert.equal(flood.status, 1);
  assert.equal(flood.stdout.trim().split('\n').length, 101);
  rmSync(join(cwd, 'node_modules/.bin/vite'));
  assert.equal(run('vite-dev').status, 2);
});

test('invalid targets never launch tools', (t) => {
  const { run, calls } = fixture(t);
  for (const [name, env] of [
    ['gh-run-watch', { EMDASH_REPO: 'owner/repo', EMDASH_RUN_ID: '--help' }],
    ['wrangler-tail', { EMDASH_WORKER: '-remote' }],
    ['wrangler-logs', { EMDASH_LOG: 'missing' }],
  ]) {
    assert.notEqual(run(name, env).status, 0);
  }
  assert.throws(calls, { code: 'ENOENT' });
});

test('run observation distinguishes command failure from a confirmed workflow outcome', (t) => {
  const { run, calls } = fixture(t);
  function observe(view, code = '0') {
    return run('gh-run-watch', {
      EMDASH_REPO: 'owner/repo',
      EMDASH_RUN_ID: '42',
      VIEW: JSON.stringify(view),
      RESULT: code,
    });
  }
  const report = { databaseId: 42, status: 'completed', conclusion: 'success' };
  assert.equal(observe(report).status, 0);
  assert.equal(observe({ ...report, conclusion: 'failure' }).status, 1);
  for (const result of [
    observe({ ...report, databaseId: 43 }),
    observe({ ...report, status: 'queued' }),
    observe({}, '2'),
    run('gh-run-watch', { EMDASH_REPO: 'owner/repo', EMDASH_RUN_ID: '42', VIEW: 'private-marker' }),
  ]) {
    assert.equal(result.status, 2);
    assert.match(result.stderr, /unavailable/i);
  }
  assert.match(calls(), /run watch 42 --repo owner\/repo/);
});
