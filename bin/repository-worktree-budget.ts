import { execFileSync } from 'node:child_process';
import { mkdirSync, rmdirSync } from 'node:fs';
import { join } from 'node:path';

/** Reserve a linked-worktree slot across the repository's local allocators. */
export function withRepositoryWorktreeCapacity<T>(checkout: string, allocate: () => T, env = process.env): T {
  const configured = process.env.AGENT_SKILLS_MAX_LINKED_WORKTREES ?? '12';
  const limit = Number(configured);
  if (!/^[1-9][0-9]*$/.test(configured) || !Number.isSafeInteger(limit)) {
    throw new Error('The linked worktree budget must be a positive integer');
  }
  const git = (...args: string[]) => execFileSync('git', ['-C', checkout, ...args], { env, encoding: 'utf8' });
  const commonDirectory = git('rev-parse', '--path-format=absolute', '--git-common-dir').trimEnd();
  const lock = join(commonDirectory, 'agent-worktree-allocation.lock');
  try {
    mkdirSync(lock);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
    throw new Error('Another allocator reserved repository worktree capacity', { cause: error });
  }
  try {
    const entries = git('worktree', 'list', '--porcelain', '-z').split('\0');
    const linked = entries.filter((entry) => entry.startsWith('worktree ')).length - 1;
    if (linked >= limit) {
      throw new Error(`Repository worktree budget reached (${linked}/${limit}). Reuse or retire finished worktrees.`);
    }
    return allocate();
  } finally {
    rmdirSync(lock);
  }
}
