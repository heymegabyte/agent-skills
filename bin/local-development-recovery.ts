import { localCheckoutEnvironment, requireLocalWorker } from './local-development-worktree.ts';
import { execFileSync } from 'node:child_process';
import type { ProcessAdapterOptions } from './swarm-execution-kernel.ts';

/** Keep a failed worker commit reachable even if its detached worktree is later removed. */
export function createLocalDevelopmentRecovery(checkout: string): ProcessAdapterOptions['preserveForRecovery'] {
  return async (_node, directory) => {
    if (!directory) return;
    const env = localCheckoutEnvironment(checkout);
    requireLocalWorker(checkout, directory, env);
    const git = (cwd: string, ...args: string[]) => execFileSync('git', [
      '-C', cwd, '--no-replace-objects', '-c', 'core.hooksPath=/dev/null', ...args,
    ], { encoding: 'utf8', env, stdio: ['ignore', 'pipe', 'pipe'] }).trimEnd();
    const revision = git(directory, 'rev-parse', '--verify', 'HEAD^{commit}');
    if (!/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(revision)) throw new Error('Local recovery requires an exact Git commit');
    git(checkout, 'update-ref', `refs/recovery/workers/${revision}`, revision);
  };
}
