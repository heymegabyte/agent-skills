import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isCliEntrypoint } from '../bin/cli-entrypoint.ts';

const command = fileURLToPath(new URL('../bin/check-task-graph.ts', import.meta.url));

function launch(args, input) {
  const result = spawnSync(process.execPath, args, { input, encoding: 'utf8', timeout: 10000 });
  assert.equal(result.status, 0, result.error?.message ?? result.stderr);
  return result.stdout;
}

test('ordinary and decorated imports ignore a matching command argument', () => {
  for (const suffix of ['', '?copy', '#copy']) {
    const url = pathToFileURL(command).href + suffix;
    const source = 'await import(' + JSON.stringify(url) + ');';
    assert.equal(launch(['--input-type=module', '--eval', source, command]), '');
    assert.equal(launch(['--input-type=module', '-', command], source), '');
  }
});

test('a CLI launches exactly once by filename or through an installed alias', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'entry # '));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const alias = join(root, 'alias.ts');
  symlinkSync(command, alias);
  for (const path of [command, alias]) {
    assert.equal(JSON.parse(launch([path])).planningOnly, true);
  }
});

test('explicit module identity wins and older callers retain physical path matching', () => {
  const url = pathToFileURL(process.argv[1]).href;
  assert.equal(isCliEntrypoint({ url, main: false }), false);
  assert.equal(isCliEntrypoint({ url: 'data:,example', main: true }), true);
  assert.equal(isCliEntrypoint({ url }), true);
  for (const variant of [url + '?copy', url + '#copy', 'data:,example', 'invalid']) {
    assert.equal(isCliEntrypoint({ url: variant }), false);
  }
});

test('legacy metadata rejects eval arguments even when the filename matches', () => {
  const helper = new URL('../bin/cli-entrypoint.ts', import.meta.url).href;
  const source = [
    'import { isCliEntrypoint } from ' + JSON.stringify(helper) + ';',
    'console.log(isCliEntrypoint({ url: ' + JSON.stringify(pathToFileURL(command).href) + ' }));',
  ].join('\n');
  for (const args of [['-e', source], ['--eval=' + source]]) {
    assert.equal(launch(['--input-type=module', ...args, command]), 'false\n');
  }
});

const effort = new URL('../bin/effort-escalator.ts', import.meta.url);

test('an effort planner import stays silent when its filename is user data', () => {
  const source = 'await import(' + JSON.stringify(effort.href) + ');';
  assert.equal(launch(['--input-type=module', '-e', source, fileURLToPath(effort)]), '');
});

test('an installed effort planner alias emits one plan', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'effort # '));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const alias = join(root, 'plan.ts');
  symlinkSync(effort, alias);
  assert.deepEqual(JSON.parse(launch([alias, 'lint'])), JSON.parse(launch([fileURLToPath(effort), 'lint'])));
});

test('standalone commands use caller metadata without launching operational jobs', () => {
  for (const name of [
    'check-mcp-builds.mjs', 'durability-evaluation.ts', 'effort-escalator.ts',
    'evaluate-operational-scenarios.ts', 'sync-fleet-harnesses.ts',
    'theme-tools-release-chain.ts', 'triad-end-of-turn-sync.ts',
  ]) {
    const source = readFileSync(new URL('../bin/' + name, import.meta.url), 'utf8');
    assert.match(source, /^if \(isCliEntrypoint\(import\.meta\)\)/m, name);
    assert.doesNotMatch(source, /process\.argv\[1\]/, name);
  }
});
