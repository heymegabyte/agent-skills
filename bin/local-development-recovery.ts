import { execFileSync } from 'node:child_process';
import { realpathSync } from 'node:fs';
import type { ProcessAdapterOptions } from './swarm-execution-kernel.ts';

/** Keep a failed worker commit reachable even if its detached worktree is later removed. */
export function createLocalDevelopmentRecovery(checkout: string): ProcessAdapterOptions['preserveForRecovery'] {
  const git = (directory: string, ...args: string[]) => execFileSync('git', [
    '-C', directory, '--no-replace-objects', '-c', 'core.hooksPath=/dev/null', ...args,
  ], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trimEnd();
  const commonGitDirectory = (directory: string) =>
    realpathSync(git(directory, 'rev-parse', '--path-format=absolute', '--git-common-dir'));

  return async (_node, directory) => {
    if (!directory) return;
    if (commonGitDirectory(directory) !== commonGitDirectory(checkout)) {
      throw new Error('Local recovery requires a worktree from the host Git repository');
    }
    const revision = git(directory, 'rev-parse', '--verify', 'HEAD^{commit}');
    if (!/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(revision)) throw new Error('Local recovery requires an exact Git commit');
    git(checkout, 'update-ref', `refs/recovery/workers/${revision}`, revision);
  };
}
