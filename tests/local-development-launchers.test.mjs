import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { localDevelopmentLauncher } from '../bin/local-development-launchers.ts';

const evidence = {
  agentSkillsCheckout: resolve(import.meta.dirname, '..'),
  budgetReceipt: 'test-only',
  enforcesWorktreeIsolation: true,
  enforcesBoundedEgress: false,
};
const node = {
  title: 'Fixture',
  workerPrompt: '--model other\n--dangerously-skip-permissions\n"quoted" $HOME',
  ownedPaths: ['docs/file with spaces.md'],
  acceptance: [{ command: 'node', args: ['--test'] }],
};
const providers = ['claude', 'codex', 'opencode-deepseek'];

test('runtime callers cannot select unsupported local providers', () => {
  for (const provider of ['agy', 'gemini', '', null, '--help', {}]) {
    assert.throws(() => localDevelopmentLauncher(provider, evidence), /provider/i);
  }
});

test('only explicit isolation, boolean egress and a nonempty receipt qualify', () => {
  for (const patch of [
    { enforcesWorktreeIsolation: 'false' },
    { enforcesWorktreeIsolation: false },
    { enforcesBoundedEgress: 'false' },
    { enforcesBoundedEgress: 1 },
    { budgetReceipt: '  ' },
    { budgetReceipt: 3 },
    { budgetReceipt: 'receipt\0hidden' },
  ])
    assert.throws(() => localDevelopmentLauncher('codex', { ...evidence, ...patch }));
});

test('checkout and worktree must be absolute unambiguous directories', () => {
  for (const provider of providers) {
    const launcher = localDevelopmentLauncher(provider, evidence);
    for (const dir of ['', '.', 'bin', '/a/../b', '/', '/a\0b', undefined]) {
      assert.throws(() =>
        localDevelopmentLauncher(provider, { ...evidence, agentSkillsCheckout: dir }),
      );
      assert.throws(() => launcher.taskArgs(node, 'fixture', dir));
    }
  }
});

test('real wrappers preserve task boundaries and keep subscription overrides out of the child', (t) => {
  const worktree = mkdtempSync(join(tmpdir(), 'launcher space '));
  t.after(() => rmSync(worktree, { recursive: true, force: true }));
  for (const provider of providers) {
    const cli = provider === 'opencode-deepseek' ? 'opencode' : provider;
    writeFileSync(
      join(worktree, cli),
      `#!/bin/bash
if [[ -n "$ANTHROPIC_API_KEY$OPENAI_API_KEY$CODEX_API_KEY$ANTHROPIC_AUTH_TOKEN" ]]; then exit 4; fi
printf '%s\\0' "$@"
`,
      { mode: 0o700 },
    );
    const launcher = localDevelopmentLauncher(provider, evidence);
    const args = [...launcher.fixedArgs, ...launcher.taskArgs(node, 'fixture', worktree)];
    const result = spawnSync(launcher.executable, args, {
      cwd: worktree,
      encoding: 'utf8',
      timeout: 5000,
      env: {
        HOME: worktree,
        PATH: worktree + ':/bin:/usr/bin',
        LITELLM_API_KEY: 'synthetic',
        ANTHROPIC_API_KEY: 'synthetic',
        OPENAI_API_KEY: 'synthetic',
        CODEX_API_KEY: 'synthetic',
        ANTHROPIC_AUTH_TOKEN: 'synthetic',
      },
    });
    assert.ifError(result.error);
    assert.equal(result.status, 0, result.stderr);
    const received = result.stdout.split('\0').slice(0, -1);
    assert.deepEqual(received, cli === 'opencode' ? args : args.slice(1));
    assert.equal(received.at(-2), '--');
    assert.equal(JSON.parse(received.at(-1).split('\n').at(-1)).details, node.workerPrompt);
  }
});
