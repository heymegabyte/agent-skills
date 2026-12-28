import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { assertContextWorktree, captureContextWorktree } from '../bin/context-worktree.ts';

test('context evidence is scoped to the worktree and detects same-path edits', () => {
  const root = mkdtempSync(join(tmpdir(), 'context-worktree-'));
  try {
    const git = (...args: string[]) => execFileSync('git', ['-C', root, ...args]);
    git('init', '-q');
    writeFileSync(join(root, 'source.ts'), 'export const x = 1;\n');
    git('add', 'source.ts');
    git('-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', 'commit', '-qm', 'fixture');
    const capture = () => captureContextWorktree('fixture', root);
    const original = capture();
    assertContextWorktree(original, capture());
    const linked = join(root, 'linked');
    git('worktree', 'add', '--detach', linked);
    assert.throws(() => assertContextWorktree(original, captureContextWorktree('fixture', linked)), /worktreeRoot/);
    git('worktree', 'remove', linked);
    writeFileSync(join(root, 'source.ts'), 'export const x = 2;\n');
    const dirty = capture();
    git('config', 'diff.mnemonicPrefix', 'true');
    git('config', 'diff.context', '0');
    assertContextWorktree(dirty, capture());
    writeFileSync(join(root, 'source.ts'), 'export const x = 3;\n');
    assert.throws(() => assertContextWorktree(dirty, capture()), /dirtyFingerprint/);
    const extra = join(root, 'extra.ts');
    writeFileSync(extra, 'one');
    const untracked = capture();
    writeFileSync(extra, 'two');
    assert.throws(() => assertContextWorktree(untracked, capture()), /dirtyFingerprint/);
  } finally {
    rmSync(root, { force: true, recursive: true });
  }
});

test('foreign Git settings cannot redirect linked checkout evidence', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'context-foreign-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const linked = join(root, 'linked');
  const other = join(root, 'other');
  for (const name of ['main', 'other']) {
    const dir = join(root, name);
    execFileSync('git', ['init', '-q', dir]);
    const git = (...args: string[]) => execFileSync('git', ['-C', dir, ...args]);
    git('-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', 'commit', '--allow-empty', '-qm', name);
    if (name === 'main') git('worktree', 'add', '-q', '--detach', linked);
  }
  writeFileSync(join(linked, 'draft'), 'local');
  const expected = captureContextWorktree('fixture', linked);
  const original = process.env;
  try {
    process.env = { ...original, GIT_DIR: join(other, '.git'), GIT_WORK_TREE: other };
    assert.deepEqual(captureContextWorktree('fixture', linked), expected);
    assert.equal(process.env.GIT_WORK_TREE, other);
    assert.throws(() => captureContextWorktree('fixture', ''), /checkout/);
    process.env = original;
    execFileSync('git', ['-C', linked, 'add', 'draft']);
    const staged = captureContextWorktree('fixture', linked);
    assert.notDeepEqual(staged, expected);
    process.env = { ...original, GIT_INDEX_FILE: join(other, '.git', 'index') };
    assert.deepEqual(captureContextWorktree('fixture', linked), staged);
  } finally {
    process.env = original;
  }
});
