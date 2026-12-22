import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { lstatSync, readFileSync, readlinkSync, realpathSync } from 'node:fs';
import { join } from 'node:path';

export interface ContextWorktree {
  repoId: string;
  worktreeRoot: string;
  commit: string;
  dirtyFingerprint: string;
}

// Hooks can point even git -C at the invoking repository or its temporary index.
export function contextGitEnvironment(source: NodeJS.ProcessEnv = process.env): NodeJS.ProcessEnv {
  return Object.fromEntries(Object.entries(source).filter(([key]) => !/^GIT_/i.test(key)));
}

export function captureContextWorktree(repoId: string, checkout: string): ContextWorktree {
  if (!repoId.trim()) throw new Error('Context worktree requires a repository ID');
  if (!checkout.trim()) throw new Error('Context worktree requires a checkout');
  const env = contextGitEnvironment();
  const git = (cwd: string, ...args: string[]) => execFileSync('git', ['-C', cwd, ...args], {
    env,
    timeout: 15_000,
    maxBuffer: 32 * 1024 * 1024,
  });
  const worktreeRoot = realpathSync(git(checkout, 'rev-parse', '--show-toplevel').toString().replace(/\n$/, ''));
  const commit = git(worktreeRoot, 'rev-parse', '--verify', 'HEAD').toString().trim();
  const hash = createHash('sha256');
  const add = (data: Buffer) => {
    hash.update(String(data.length));
    hash.update(':');
    hash.update(data);
  };
  const diffArgs = [
    '--binary', '--full-index', '--no-color', '--no-ext-diff', '--no-textconv',
    '--ignore-submodules=none', '--submodule=short', '--no-renames',
    '--src-prefix=a/', '--dst-prefix=b/', '--diff-algorithm=myers', '--no-indent-heuristic',
    '--unified=3', '--inter-hunk-context=0',
  ];
  add(git(worktreeRoot, '-c', 'diff.mnemonicPrefix=false', 'diff', '--cached', ...diffArgs, 'HEAD', '--'));
  add(git(worktreeRoot, '-c', 'diff.mnemonicPrefix=false', 'diff', ...diffArgs, '--'));
  const untracked = git(worktreeRoot, 'ls-files', '--others', '--exclude-standard', '-z');
  add(untracked);
  const paths = untracked.toString('utf8');
  if (!Buffer.from(paths).equals(untracked)) throw new Error('Cannot fingerprint non-UTF-8 untracked paths');
  for (const path of paths.split('\0').slice(0, -1)) {
    const file = join(worktreeRoot, path);
    const stat = lstatSync(file);
    if (stat.isSymbolicLink()) {
      add(Buffer.from('symlink'));
      add(readlinkSync(file, { encoding: 'buffer' }));
    } else {
      if (!stat.isFile() || stat.size > 32 * 1024 * 1024) {
        throw new Error(`Cannot fingerprint untracked path: ${path}`);
      }
      add(Buffer.from(String(stat.mode & 0o111)));
      add(readFileSync(file));
    }
  }
  if (git(worktreeRoot, 'rev-parse', '--verify', 'HEAD').toString().trim() !== commit) {
    throw new Error('Worktree HEAD moved while capturing context');
  }
  return { repoId, worktreeRoot, commit, dirtyFingerprint: hash.digest('hex') };
}

export function assertContextWorktree(expected: ContextWorktree, observed: ContextWorktree): void {
  for (const key of ['repoId', 'worktreeRoot', 'commit', 'dirtyFingerprint'] as const) {
    if (expected[key] !== observed[key]) throw new Error(`Context worktree mismatch: ${key}`);
  }
}
