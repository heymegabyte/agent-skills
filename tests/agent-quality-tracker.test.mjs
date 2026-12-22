import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const url = new URL('../bin/agent-quality-tracker.mjs', import.meta.url);
const script = fileURLToPath(url);
const record = (overrides = {}) => ({ agent: 'example', tokensIn: 2, tokensOut: 3, corrected: false, ...overrides });
const rows = entries => entries.map(entry => JSON.stringify(entry)).join('\n');

function launch(args) {
  const result = spawnSync(process.execPath, args, { encoding: 'utf8', timeout: 5000 });
  assert.ifError(result.error);
  return result;
}

function fixture(t, data) {
  const dir = mkdtempSync(join(tmpdir(), 'agent tracker # '));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const path = join(dir, 'PRIVATE_FIXTURE.ndjson');
  writeFileSync(path, data);
  return path;
}

function report(t, data) {
  const result = launch([script, '--input', fixture(t, data)]);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, '');
  assert.doesNotMatch(result.stdout, /PRIVATE_FIXTURE/);
  return result.stdout;
}

function reject(args, diagnostic) {
  const result = launch([script, ...args]);
  assert.equal(result.status, 1);
  assert.equal(result.stdout, '');
  assert.match(result.stderr, diagnostic);
  assert.doesNotMatch(result.stderr, /PRIVATE_FIXTURE|TypeError|\n\s+at /);
}

test('inherited names are independent and totals weight actual runs', t => {
  const out = report(t, rows([
    record({ agent: 'constructor', corrected: true, task: 'PRIVATE_FIXTURE' }),
    record({ agent: '__proto__' }), record({ agent: 'constructor', tokensOut: 6 }),
    record({ agent: 'toString' }),
  ]));
  assert.match(out, /^\nAgent Quality Report\n={72}\n\nAgent /);
  assert.match(out, /constructor\s+2\s+7\s+50\.0%\s+opus/);
  assert.match(out, /__proto__\s+1\s+5\s+0\.0%\s+haiku/);
  assert.match(out, /toString\s+1\s+5/);
  assert.match(out, /Total runs: 4 .*Overall correction rate: 25\.0%/);
});

test('a malformed record reports its physical line without private text or partial output', t => {
  const data = '\n' + rows([record()]) + '\r\n\n{"task":"PRIVATE_FIXTURE"';
  reject(['--input', fixture(t, data)], /line 4\b/);
});

test('invalid metrics, names, totals and empty input fail closed', t => {
  for (const entry of [
    null, [], {}, record({ agent: '  ' }), record({ agent: 1 }), record({ agent: 'bad\nPRIVATE_FIXTURE' }),
    record({ agent: '\x1b[2J' }), record({ agent: 'a\u202eb' }), record({ tokensIn: '2' }),
    record({ tokensOut: -1 }), record({ tokensOut: 0.5 }), record({ corrected: 'false' }),
    record({ corrected: undefined }), record({ tokensIn: Number.MAX_SAFE_INTEGER }),
  ]) reject(['--input', fixture(t, rows([entry]))], /line 1\b/);
  const huge = record({ tokensIn: Number.MAX_SAFE_INTEGER, tokensOut: 0 });
  reject(['--input', fixture(t, rows([huge, record()]))], /line 2\b/);
  reject(['--input', fixture(t, ' \r\n\n')], /empty/);
  reject(['--input', fixture(t, Buffer.from([0xff]))], /UTF-8/);
});

test('thresholds stay strict and long columns remain distinct', t => {
  const series = (agent, n) => Array.from({ length: n }, (_, i) => record({ agent, corrected: i === 0 }));
  const name = 'a'.repeat(31);
  const out = report(t, rows([
    ...series('quarter', 4), ...series('twentieth', 20),
    record({ agent: 'boundary', tokensIn: 19997 }), record({ agent: name, tokensIn: 1000000000 }),
  ]));
  assert.match(out, /quarter\s+4\s+5\s+25\.0%\s+sonnet/);
  assert.match(out, /twentieth\s+20\s+5\s+5\.0%\s+sonnet/);
  assert.match(out, /boundary\s+1\s+20000\s+0\.0%\s+sonnet/);
  assert.match(out, /a{31}\s+1\s+1000000003\s+0\.0%/);
});

test('ambiguous arguments and file errors never reflect input paths', t => {
  const path = fixture(t, rows([record()]));
  for (const args of [['--input', path, '--input', path], ['--input', path, 'extra'],
    ['--input', path, '--unknown'], ['--input', path, '--input']]) reject(args, /usage/i);
  reject(['--input', path + '.missing'], /input/);
});

test('UTF-8 records and CRLF survive chunk boundaries and a final unterminated line', t => {
  const large = record({ agent: 'café', task: '🎵'.repeat(40000) });
  const data = JSON.stringify(large) + '\r\n' + JSON.stringify(large);
  assert.match(report(t, data), /café\s+2\s+5\s+0\.0%/);
});

test('imports ignore script-shaped arguments and explicit file options', t => {
  const path = fixture(t, rows([record()]));
  const result = launch(['--input-type=module', '--eval', 'await import(' + JSON.stringify(url.href) + ')',
    script, '--input', path]);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout + result.stderr, '');
});

test('an invalid byte sequence identifies the affected physical line', t => {
  const data = Buffer.concat([Buffer.from(rows([record()]) + '\n\n'), Buffer.from([0xf0, 0x9f])]);
  reject(['--input', fixture(t, data)], /UTF-8 on line 3/);
});
