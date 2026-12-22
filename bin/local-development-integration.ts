import { localCheckoutEnvironment, requireLocalWorker } from './local-development-worktree.ts';
import { execFileSync } from 'node:child_process';
import type { ProcessAdapterOptions } from './swarm-execution-kernel.ts';

/** Integrate accepted commits into a dedicated local checkout through the scheduler's serial boundary. */
export function createLocalDevelopmentIntegration(checkout: string): ProcessAdapterOptions['integrate'] {
  return async (_node, directory, accepted, base) => {
    const env = localCheckoutEnvironment(checkout);
    requireLocalWorker(checkout, directory, env);
    const git = (...args: string[]) => execFileSync('git', [
      '-C', checkout, '--no-replace-objects', '--literal-pathspecs', '-c', 'core.hooksPath=/dev/null', ...args,
    ], { encoding: 'utf8', env, stdio: ['ignore', 'pipe', 'pipe'] }).trimEnd();
    const requireClean = () => {
      if (git('status', '--porcelain=v1', '--untracked-files=all', '--ignore-submodules=none')) {
        throw new Error('Local integration requires a clean host checkout');
      }
    };
    for (const revision of [accepted, base]) {
      if (!/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(revision) || git('rev-parse', '--verify', `${revision}^{commit}`) !== revision) {
        throw new Error('Local integration requires exact Git commits');
      }
    }
    const workerHead = execFileSync('git', ['-C', directory, '--no-replace-objects', 'rev-parse', '--verify', 'HEAD'], {
      encoding: 'utf8', env, stdio: ['ignore', 'pipe', 'pipe'],
    }).trim();
    if (workerHead !== accepted) throw new Error('Local integration requires the accepted worker HEAD');
    requireClean();
    const head = git('rev-parse', '--verify', 'HEAD');
    git('merge-base', '--is-ancestor', base, head);
    git('merge-base', '--is-ancestor', base, accepted);
    const paths = git('diff', '--name-only', '-z', '--no-renames', base, accepted, '--').split('\0').filter(Boolean);

    const ancestor = git('merge-base', head, accepted);
    let revision = accepted;
    if (ancestor !== head) {
      const tree = ancestor === accepted ? git('rev-parse', `${head}^{tree}`) : git('merge-tree', '--write-tree', head, accepted);
      if (!/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(tree)) throw new Error('Git did not produce a clean integration tree');
      for (const path of paths) {
        if (git('ls-tree', '-z', accepted, '--', path) !== git('ls-tree', '-z', tree, '--', path)) {
          throw new Error(`Integrated source differs from accepted source: ${path}`);
        }
      }
      revision = ancestor === accepted ? head : git('-c', 'user.name=OpenSpec Host', '-c', 'user.email=openspec@localhost',
        'commit-tree', '--no-gpg-sign', tree, '-p', head, '-p', accepted, '-m', 'Integrate accepted OpenSpec worker');
    }
    requireClean();
    if (git('rev-parse', '--verify', 'HEAD') !== head) throw new Error('Host checkout advanced during integration');
    git('merge', '--ff-only', '--no-overwrite-ignore', revision);
    if (git('rev-parse', '--verify', 'HEAD') !== revision) throw new Error('Host checkout did not reach the integration revision');
    return { sourceDigest: accepted, integratedRevision: revision };
  };
}
