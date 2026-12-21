import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  copyFileSync,
  linkSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'guide # '));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  mkdirSync(join(dir, 'bin'));
  const script = join(dir, 'bin/sync-llms.mjs');
  copyFileSync(new URL('../bin/sync-llms.mjs', import.meta.url), script);
  const index = join(dir, 'llms.txt');
  const source = join(dir, 'CONVENTIONS.md');
  const output = join(dir, 'llms-full.txt');
  writeFileSync(index, 'Index\r\n');
  const run = (...args) => spawnSync(process.execPath, [script, ...args], { cwd: tmpdir() });
  return { dir, index, source, output, run };
}

test('invalid source bytes cannot replace an existing guide', (t) => {
  const { source, output, run } = fixture(t);
  writeFileSync(output, 'Previous');
  for (const value of [Buffer.from([0xff]), '', '  \n', 'before\0after']) {
    writeFileSync(source, value);
    assert.equal(run('--write').status, 1);
    assert.equal(readFileSync(output, 'utf8'), 'Previous');
  }
});

test('reject linked input even if the content looks valid', (t) => {
  const { source, index, output, run } = fixture(t);
  symlinkSync(index, source);
  writeFileSync(output, 'Previous');
  assert.equal(run('--write').status, 1);
  assert.equal(readFileSync(output, 'utf8'), 'Previous');
});

test('replace hard-linked output without truncating the index', (t) => {
  const { dir, source, index, output, run } = fixture(t);
  linkSync(index, output);
  writeFileSync(source, 'Résumé\r\n');
  assert.equal(run('--write').status, 0);
  assert.equal(readFileSync(index, 'utf8'), 'Index\r\n');
  assert.equal(readFileSync(output, 'utf8'), 'Index\r\n\n## Full Conventions\n\nRésumé\r\n');
  assert.equal(run('--check').status, 0);
  assert.equal(readdirSync(dir).length, 4);
});

test('conventions separate local targets and current account facts', () => {
  const source = readFileSync(new URL('../CONVENTIONS.md', import.meta.url), 'utf8');
  assert.doesNotMatch(
    source,
    /2026-09-30.endive|47 CF Workers|rewrote the runtime|gh pr merge --merge --delete-branch/,
  );
  assert.match(source, /distinct source branch/);
  assert.match(source, /commitlint.config.cjs/);
  assert.match(source, /nonce.*response/);
});

test('guide preserves a blank separator even without a final index newline', (t) => {
  const { source, index, output, run } = fixture(t);
  writeFileSync(index, '- [Last entry](README.md)');
  writeFileSync(source, '# Conventions\n');
  assert.equal(run('--write').status, 0);
  assert.equal(readFileSync(output, 'utf8'),
    '- [Last entry](README.md)\n\n## Full Conventions\n\n# Conventions\n');
  assert.equal(run('--check').status, 0);
});

test('replacing a shared guide preserves permissions under a restrictive umask',
  { skip: process.platform === 'win32' }, async (t) => {
    const { chmodSync, statSync } = await import('node:fs');
    const { dir, source, output } = fixture(t);
    writeFileSync(source, 'Conventions');
    writeFileSync(output, 'Previous');
    chmodSync(output, 0o664);
    const result = spawnSync(process.execPath, ['--input-type=module', '-e',
      "process.umask(0o077); process.argv = ['node', 'sync-llms', '--write']; await import('./bin/sync-llms.mjs');"],
      { cwd: dir });
    assert.equal(result.status, 0, result.stderr.toString());
    assert.equal(statSync(output).mode & 0o777, 0o664);
  });
