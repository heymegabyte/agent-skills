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
