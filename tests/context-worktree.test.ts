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
