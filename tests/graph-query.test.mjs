import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import test from 'node:test';
import { captureContextWorktree } from '../bin/context-worktree.ts';
import {
  createRunState,
  digest,
  recordContextCheckpoint,
  registerDurableTask,
  saveRunState,
} from '../bin/orchestration-run-state.ts';

const repo = resolve(import.meta.dirname, '..');
const entry = 'bin/context-graph-query.ts';
const manifest = 'config/context-graph-runtime.json';
const { files } = JSON.parse(readFileSync(join(repo, manifest), 'utf8'));
const query = { paths: ['src/a.ts'], args: { function_name: 'run' } };

function fixture(t, staged = false) {
  const dir = mkdtempSync(join(tmpdir(), 'query fixture '));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  if (staged) {
    for (const file of [manifest, ...files]) {
      const target = join(dir, file);
      mkdirSync(dirname(target), { recursive: true });
      copyFileSync(join(repo, file), target);
    }
  }
  const execute = (...args) =>
    spawnSync(process.execPath, [join(staged ? dir : repo, entry), ...args], {
      cwd: dir,
      env: { HOME: dir, PATH: process.env.PATH },
      timeout: 10000,
      encoding: 'utf8',
    });
  const run = (request, tool = 'impact', ...extra) =>
    execute(
      process.execPath,
      join(dir, 'missing.json'),
      'task',
      'checkpoint',
      'repo',
      dir,
      tool,
      typeof request === 'string' ? request : JSON.stringify(request),
      ...extra,
    );
  return { dir, run, execute, journal: join(dir, '.ruflo/fallbacks.jsonl') };
}

test('revision files alone load the query CLI and publish one fallback', (t) => {
  const { run, journal } = fixture(t, true);
  const result = run(query);
  assert.equal(result.status, 75, result.stderr);
  const event = JSON.parse(readFileSync(journal, 'utf8'));
  assert.equal(event.next_tier, 'serena_or_grep');
  assert.equal(result.stdout, event.banner + '\nserena_or_grep\n');
});

test('doctor admits the exact bundled publisher and rejects an unrelated sibling', () => {
  const program = `
import json, runpy, sys
from subprocess import CompletedProcess
from unittest.mock import patch
sys.path.insert(0, 'control-plane')
reader = runpy.run_path('control-plane/rtk-doctor.py')['context_bundle_files']
def check(files):
    with patch('subprocess.run', return_value=CompletedProcess([], 0, json.dumps(dict(files=files)).encode())):
        return reader('a' * 40)
print(json.dumps(check(json.load(sys.stdin))))
try:
    check(['bin/other.py'])
except ValueError:
    pass
else:
    raise AssertionError('admitted unrelated script')
`;
  const output = execFileSync('python3', ['-B', '-c', program], {
    cwd: repo,
    input: JSON.stringify(files),
    encoding: 'utf8',
    timeout: 10000,
  });
  assert.deepEqual(JSON.parse(output), [manifest, ...files]);
  assert.ok(files.includes('bin/workflow-fallback.py'));
});

test('coverage paths use one unambiguous repository-relative spelling', (t) => {
  const { run, journal } = fixture(t);
  for (const path of ['.', 'x//y', 'src/./a', 'C:/work/a', 'a\\b', 'a\0b', '/tmp/x', '../x']) {
    const result = run({ paths: [path], args: {} }, 'search_graph');
    assert.equal(result.status, 1);
    assert.match(result.stderr, /relative coverage paths/);
  }
  assert.ok(!existsSync(journal));
});

test('malformed input cannot trigger fallback or print request fragments', (t) => {
  const { run, journal } = fixture(t);
  const invalid = [
    run(query, 'impact', 'extra'),
    run({ ...query, args: { ...query.args, include_tests: 'false' } }),
    run({ ...query, args: { ...query.args, code_path: query.paths[0], references: ['D:/bad'] } }),
    run(
      {
        ...query,
        args: { slices: ['a.', 'a.b'].map((symbol) => ({ symbol, path: query.paths[0] })) },
      },
      'change_plan',
    ),
    run({ ...query, ignored: true }),
    run('{"private-fragment":INVALID}'),
  ];
  for (const result of invalid) {
    assert.equal(result.status, 1, result.stdout);
    assert.equal(result.stdout, '');
    assert.doesNotMatch(result.stderr, /private-fragment/);
  }
  assert.ok(!existsSync(journal));
});

test('a binding is withheld when state changes during worktree verification', (t) => {
  const { dir, execute } = fixture(t, true);
  const policy = JSON.parse(readFileSync(join(dir, 'config/instruction-targets.json'), 'utf8'));
  writeFileSync(
    join(dir, 'bin/context-worktree.ts'),
    `
    export function contextGitEnvironment() { throw new Error("unexpected graph call"); }
    export function captureContextWorktree() { return { worktreeRoot: '/fixture' }; }
    export function assertContextWorktree() {}
  `,
  );
  writeFileSync(
    join(dir, 'bin/orchestration-run-state.ts'),
    `
    let revision = 0;
    export function loadRunState() {
      return {stateDigest: ++revision, checkpoints: [{checkpointId:'head', context:{
        graph:{}, taskId:'task', expiresAt:'2099-01-01T00:00:00Z',
        policyVersion:${JSON.stringify(policy.canonicalPolicy.policyVersion)}
      }}]};
    }
  `,
  );
  const result = execute('--binding', process.execPath, 'state', 'task', 'repo', dir);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /changed or expired/);
  assert.equal(result.stdout, '');
});

test('staged CLI binds a real local checkpoint and rejects changed source', (t) => {
  const { dir, execute } = fixture(t, true);
  const checkout = join(dir, 'repo');
  mkdirSync(checkout);
  const git = (...args) =>
    execFileSync('git', ['-C', checkout, ...args], {
      env: {
        PATH: process.env.PATH,
        HOME: dir,
        GIT_CONFIG_NOSYSTEM: '1',
        GIT_CONFIG_GLOBAL: '/dev/null',
      },
    });
  git('init', '-q');
  git(
    '-c',
    'user.name=Test',
    '-c',
    'user.email=test@example.invalid',
    'commit',
    '--allow-empty',
    '-qm',
    'fixture',
  );
  const policy = JSON.parse(readFileSync(join(dir, 'config/instruction-targets.json'), 'utf8'));
  const state = recordContextCheckpoint(
    registerDurableTask(
      createRunState('run', 'change'),
      { taskId: 'task', taskDigest: digest({ fixture: true }), owner: 'fixture' },
      new Date().toISOString(),
    ),
    {
      worktree: captureContextWorktree('repo', checkout),
      taskId: 'task',
      policyVersion: policy.canonicalPolicy.policyVersion,
      toolVersions: { graph: 'fixture' },
      graph: { project: 'fixture', generation: 'g1', scope: 'worktree' },
      evidence: [],
      decisions: [],
      failedAttempts: [],
      uncertainties: [],
      tests: [],
      nextAction: 'Verify binding',
      expiresAt: new Date(Date.now() + 120000).toISOString(),
    },
    new Date().toISOString(),
  );
  const path = join(dir, 'state.json');
  saveRunState(path, state);
  const bind = () => execute('--binding', process.execPath, path, 'task', 'repo', checkout);
  const bound = bind();
  assert.equal(bound.status, 0, bound.stderr);
  assert.equal(JSON.parse(bound.stdout).checkpointId, state.checkpoints.at(-1).checkpointId);
  writeFileSync(join(checkout, 'change.txt'), 'modified');
  const stale = bind();
  assert.equal(stale.status, 1);
  assert.match(stale.stderr, /dirtyFingerprint/);
  assert.equal(stale.stdout, '');
});
