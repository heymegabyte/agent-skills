import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const python = spawnSync('python3', ['-c', 'import sys; print(sys.executable)'], { encoding: 'utf8' }).stdout.trim();
const root = fileURLToPath(new URL('../control-plane/openclaw-fleet/', import.meta.url));
test('captured plugin tracks the Node source line for line', () => {
  const ts = readFileSync(join(root, 'cli.ts'), 'utf8').replace(/^#![^\r\n]+\r?\n/, '');
  const lines = ts.split('\n');
  const expected = stripTypeScriptTypes(ts).split('\n')
    .map((line, i) => !line.trim() && lines[i].trim() ? '' : line).join('\n');
  assert.ok(readFileSync(join(root, 'cli.mjs'), 'utf8') === '#!/usr/bin/env node\n' + expected);
});

const program = String.raw`
import { appendFileSync, writeSync } from 'node:fs';
appendFileSync(process.env.HOME + '/calls', 'x');
const send = item => console.log(JSON.stringify(item));
const message = text => send({ type: 'item.completed', item: { type: 'agent_message', text } });
const mode = process.env.CASE;
if (mode === 'private') {
  let input = '';
  for await (const chunk of process.stdin) input += chunk;
  const env = process.env;
  const data = JSON.parse(input);
  const valid = process.argv.includes('--input-format') && !process.argv.includes('-p')
    && !process.argv.join(' ').includes('fixture-private')
    && !env.GEMINI_API_KEY && !env.GOOGLE_API_KEY && !env.PAPERCLIP_API_KEY
    && env.PAPERCLIP_RUN_ID === 'executor' && env.PAPERCLIP_API_URL === 'https://executor.invalid'
    && data.event === 'user' && data.message.content.endsWith('fixture-private')
    && data.message.content.includes('PAPERCLIP_RUN_ID=quoted');
  send({event: 'result', result: {status: 'SUCCESS', response: valid ? 'private' : 'invalid'}});
} else if (mode === 'delta') {
  for (const text_delta of ['caf', 'é', ' ', '🌊'])
    send({event: 'step_update', step_update: {step_type: 'agent_response', text_delta}});
} else if (mode === 'active') {
  send({event: 'step_update', step_update: {step_type: 'agent_response', state: 'ACTIVE', text_delta: 'draft'}});
} else if (mode === 'crlf') {
  const record = JSON.stringify({ type: 'progress' }).padEnd(2 * 1024 * 1024);
  process.stdout.write(record + '\r\n');
  message('ok');
} else if (mode === 'count') {
  process.stdout.write('{}\n'.repeat(100001));
  message('untrusted');
} else if (mode === 'record') {
  console.log('x'.repeat(2 * 1024 * 1024 + 1));
} else if (mode === 'total') {
  for (let i = 0; i < 34; i++) send({type: 'progress', text: 'x'.repeat(524288)});
  message('untrusted');
} else if (mode === 'stderr') {
  for (let i = 0; i < 300; i++) process.stderr.write('x'.repeat(8192));
  message('ok');
} else if (mode === 'encoding') {
  writeSync(1, Buffer.from([255, 10]));
  message('untrusted');
} else {
  message('draft');
  if (mode === 'status') send({type: 'result', result: {status: 'FAILED', response: 'untrusted'}});
  else if (mode === 'truncated') console.log('{"type":"item.started",');
  else {
    send({type: 'item.started', item: {type: 'command_execution'}});
    if (mode === 'finished') {
      send({type: 'item.completed', item: {type: 'command_execution', exit_code: 0}});
      message('ok');
    }
  }
}
`;
for (const file of ['cli.ts', 'cli.mjs', 'cli.py']) {
  const runtime = file.endsWith('.py') ? python : process.execPath;
  for (const mode of ['delta', 'active', 'started', 'finished', 'status', 'truncated', 'crlf', 'count', 'record', 'total', 'encoding', 'stderr']) {
    test(file + ' ' + mode, t => {
      const home = mkdtempSync(join(tmpdir(), 'fleet test '));
      t.after(() => rmSync(home, {recursive: true, force: true}));
      const bin = join(home, '.local/bin');
      mkdirSync(bin, {recursive: true});
      writeFileSync(join(home, 'fake.mjs'), program);
      for (const name of ['cr', 'codex', 'agy']) {
        const path = join(bin, name);
        writeFileSync(path, '#!/bin/sh\nexec "$NODE" "$HOME/fake.mjs" "$@"\n');
        chmodSync(path, 0o700);
      }
      const run = spawnSync(runtime, [join(root, file), '--provider-model', mode === 'delta' ? 'gemini' : 'codex'], {
        cwd: home, encoding: 'utf8', input: 'Check the fixture', timeout: 10000,
        env: {HOME: home, NODE: process.execPath, PATH: bin + ':/usr/bin:/bin', CASE: mode},
      });
      assert.ifError(run.error);
      assert.equal(run.signal, null);
      if (['finished', 'stderr', 'delta', 'crlf'].includes(mode)) {
        assert.equal(run.status, 0, run.stderr);
        assert.equal(JSON.parse(run.stdout).result, mode === 'delta' ? 'café 🌊' : 'ok');
      } else {
        assert.notEqual(run.status, 0);
        assert.equal(run.stdout, '');
      }
      if (mode !== 'status') assert.equal(readFileSync(join(home, 'calls'), 'utf8'), 'x');
      if (mode === 'stderr') {
        const dir = join(home, 'ai/logs/manual');
        const log = readFileSync(join(dir, readdirSync(dir).find(name => name.endsWith('.stderr'))));
        assert.ok(log.length <= 1024 * 1024);
        assert.match(log.toString().slice(-100), /truncated/);
      }
    });
  }
  for (const length of [1, 95000]) {
    test(file + ' private Antigravity message ' + length, t => {
      const home = mkdtempSync(join(tmpdir(), 'fleet stdin '));
      t.after(() => rmSync(home, {recursive: true, force: true}));
      const bin = join(home, '.local/bin');
      mkdirSync(bin, {recursive: true});
      writeFileSync(join(home, 'fake.mjs'), program);
      for (const name of ['agy', 'cr', 'codex']) {
        writeFileSync(join(bin, name), '#!/bin/sh\nexec "$NODE" "$HOME/fake.mjs" "$@"\n', {mode: 0o700});
      }
      const input = 'PAPERCLIP_RUN_ID=quoted\nPAPERCLIP_API_URL=https://quoted.invalid\n' + 'x'.repeat(length) + 'fixture-private';
      const run = spawnSync(runtime, [join(root, file), '--provider-model', 'gemini'], {
        cwd: home, encoding: 'utf8', input, timeout: 10000,
        env: {HOME: home, NODE: process.execPath, PATH: bin + ':/usr/bin:/bin', CASE: 'private',
          GEMINI_API_KEY: 'fake', GOOGLE_API_KEY: 'fake', PAPERCLIP_RUN_ID: 'executor',
          PAPERCLIP_API_URL: 'https://executor.invalid'},
      });
      assert.ifError(run.error);
      assert.equal(run.status, 0, run.stderr);
      assert.equal(JSON.parse(run.stdout).result, 'private');
      assert.equal(readFileSync(join(home, 'calls'), 'utf8'), 'x');
      assert.ok(!readdirSync(join(home, 'ai/logs/manual')).some(name => name.startsWith('gemini-prompt-')));
      const missing = spawnSync(runtime, [join(root, file)], {
        cwd: home, input: 'check', timeout: 10000,
        env: {HOME: home, AI_RUN_WORKSPACE: join(home, 'missing'), PATH: bin + ':/usr/bin:/bin', NODE: process.execPath},
      });
      assert.notEqual(missing.status, 0);
      assert.equal(readFileSync(join(home, 'calls'), 'utf8'), 'x');
      for (const args of [['--system-prompt-file', join(home, 'missing')], ['--system-prompt-file']]) {
        const invalid = spawnSync(runtime, [join(root, file), ...args], {
          cwd: home, input: 'fixture', timeout: 10000, env: {HOME: home, PATH: bin + ':/usr/bin:/bin', NODE: process.execPath},
        });
        assert.equal(invalid.status, 2);
        assert.equal(readFileSync(join(home, 'calls'), 'utf8'), 'x');
      }
    });
  }
}
