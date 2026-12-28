import { promisify } from 'node:util';
import { spawn, execFile } from 'node:child_process';
import { lstatSync, realpathSync } from 'node:fs';
import { isAbsolute, join } from 'node:path';
import { createInterface } from 'node:readline';

const env = process.env;
const name = process.argv[2];

function target(value, pattern) {
  if (!value || !pattern.test(value)) throw new Error('Invalid target');
  return value;
}

const execute = promisify(execFile);
const controller = new AbortController();
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => controller.abort());

async function watchRun() {
  const repo = target(env.EMDASH_REPO, /^[a-zA-Z0-9][a-zA-Z0-9-]*\/[a-zA-Z0-9_][a-zA-Z0-9_.-]*$/);
  const id = target(env.EMDASH_RUN_ID, /^[1-9][0-9]*$/);
  const options = {
    env: { ...env, GH_PROMPT_DISABLED: '1', GH_HOST: 'github.com' },
    signal: controller.signal,
    killSignal: 'SIGKILL',
  };
  const targetArgs = [id, '--repo', repo];
  await execute('gh', ['run', 'watch', ...targetArgs, '--compact'], {
    ...options,
    timeout: 1200000,
  });
  const { stdout } = await execute(
    'gh',
    ['run', 'view', ...targetArgs, '--json', 'databaseId,status,conclusion'],
    {
      ...options,
      timeout: 30000,
      maxBuffer: 8192,
    },
  );
  const run = JSON.parse(stdout);
  if (
    !Number.isSafeInteger(run.databaseId) ||
    String(run.databaseId) !== id ||
    run.status !== 'completed' ||
    ![
      'success',
      'failure',
      'cancelled',
      'timed_out',
      'action_required',
      'skipped',
      'stale',
      'neutral',
      'startup_failure',
    ].includes(run.conclusion)
  ) {
    throw new Error('Unconfirmed run');
  }
  console.log('GitHub run ' + id + ' concluded ' + run.conclusion);
  return run.conclusion === 'success' ? 0 : 1;
}

function command() {
  const local = (tool) => join(process.cwd(), 'node_modules', '.bin', tool);
  switch (name) {
    case 'wrangler-tail':
      return [
        local('wrangler'),
        'tail',
        target(env.EMDASH_WORKER, /^[a-zA-Z0-9][a-zA-Z0-9_-]*$/),
        '--format',
        'pretty',
      ];
    case 'vite-dev':
      return [local('vite'), '--host', '127.0.0.1', '--strictPort'];
    case 'test-watch':
      return [local('vitest'), '--watch', '--reporter=default', '--no-color'];
    case 'wrangler-logs': {
      const file = env.EMDASH_LOG;
      if (!file || !isAbsolute(file) || !lstatSync(file).isFile()) throw new Error('Invalid log');
      return ['tail', '-n', '0', '-F', file];
    }
    default:
      throw new Error('Invalid monitor');
  }
}

async function streamSignals() {
  const [program, ...args] = command();
  const child = spawn(program, args, { stdio: ['ignore', 'pipe', 'pipe'] });
  function stop() {
    child.kill('SIGTERM');
    setTimeout(() => child.kill('SIGKILL'), 2000).unref();
  }
  controller.signal.addEventListener('abort', stop, { once: true });
  let remaining = 100;
  function inspect(line) {
    if (!/error|exception|uncaught|fatal|fail|enoent|cannot find/i.test(line) || !remaining) return;
    console.log(name + ' detected an error signal. Check the original output locally.');
    if (--remaining === 0) {
      console.log('Monitor reached its notification limit.');
      stop();
    }
  }
  for (const input of [child.stdout, child.stderr])
    createInterface({ input, crlfDelay: Infinity }).on('line', inspect);
  return new Promise((resolve, reject) => {
    child.once('error', reject);
    child.once('close', (code) => {
      if (!remaining) resolve(1);
      else if (code === 0 && !controller.signal.aborted) resolve(0);
      else reject(new Error('Monitor process stopped'));
    });
  });
}

async function main() {
  if (!name || env.EMDASH_MONITOR !== name || !env.EMDASH_MONITOR_ROOT) return 0;
  if (
    !isAbsolute(env.EMDASH_MONITOR_ROOT) ||
    realpathSync(env.EMDASH_MONITOR_ROOT) !== realpathSync(process.cwd())
  )
    return 0;
  return name === 'gh-run-watch' ? watchRun() : streamSignals();
}

try {
  process.exitCode = await main();
} catch {
  console.error('Monitor unavailable. Check the target, local tool, credentials and permissions.');
  process.exitCode = 2;
}
