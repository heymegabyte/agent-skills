import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import test from 'node:test';

const root = join(import.meta.dirname, '..');
const runbook = readFileSync(join(root, 'control-plane', 'INSTRUCTION-POLICY.md'), 'utf8');
const readme = readFileSync(join(root, 'README.md'), 'utf8');

test('runbook covers supported layers, provider limits, ownership, lifecycle, and troubleshooting', () => {
  for (const required of [
    'Supported layers', 'user-controlled-customization-only', 'Explicit-source fleet preflight',
    'Update from remote main', 'Roll back to a verified revision', 'Troubleshooting source selection',
    'duplicate-managed-block', 'foreign-managed-digest', 'Paperclip', 'OpenClaw',
  ]) assert.ok(runbook.includes(required), `missing ${required}`);
  assert.match(readme, /instruction policy operations runbook/);
});

test('documentation preserves the provider authority and evidence boundary', () => {
  assert.match(runbook, /does \*\*not\*\* modify, replace, or claim authority over provider-controlled/);
  assert.match(runbook, /Instruction-file presence is not runtime-loading proof/);
  assert.match(runbook, /do not prove that a provider loaded the policy/);
  assert.doesNotMatch(runbook, /(?:OPENAI|ANTHROPIC|DEEPSEEK)_API_KEY/);
  assert.doesNotMatch(runbook, /cat\s+>[^>]/);
  assert.doesNotMatch(runbook, /git\s+(?:reset\s+--hard|push\s+--force)/);
});

test('all documented bash recipes are syntactically executable', (t) => {
  const blocks = [...runbook.matchAll(/```bash\n([\s\S]*?)```/g)].map((match) => match[1]);
  assert.ok(blocks.length >= 4);
  const directory = mkdtempSync(join(tmpdir(), 'instruction-policy-docs-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  blocks.forEach((block, index) => {
    const path = join(directory, `recipe-${index}.sh`);
    writeFileSync(path, `#!/bin/bash\nset -euo pipefail\n${block}`);
    const checked = spawnSync('bash', ['-n', path], { encoding: 'utf8' });
    assert.equal(checked.status, 0, `recipe ${index}: ${checked.stderr}`);
  });
});

test('documented commands use explicit source and revision inputs', () => {
  assert.match(runbook, /--source-root "\$POLICY_REPO"/);
  assert.match(runbook, /--expected-revision "\$POLICY_REVISION"/);
  assert.match(runbook, /--check-publish-instructions/);
  assert.match(runbook, /--publish-instructions/);
  assert.doesNotMatch(runbook, /source-root "?~\/\.agentskills/);
});

test('an unsuccessful update cannot continue to merge or claim a successful check', () => {
  const recipe = runbook.split('## Update from remote main')[1].split('```bash\n')[1].split('```')[0];
  const setup = `
git() {
  case "$*" in
    "rev-parse --show-toplevel") printf '/fixture\\n' ;;
    *fetch*) test "$CASE" != fetch ;;
    *status*) if test "$CASE" = dirty; then printf '?? local\\n'; else test "$CASE" != status; fi ;;
    *merge*) printf 'merged\\n' ;;
    *rev-parse*) printf 'revision\\n' ;;
    *) return 2 ;;
  esac
}
node() { printf 'checked\\n'; }
`;
  for (const scenario of ['dirty', 'fetch', 'status', 'clean']) {
    const result = spawnSync('bash', ['-c', setup + recipe], { encoding: 'utf8', env: { CASE: scenario, PATH: '/usr/bin:/bin' } });
    assert.ifError(result.error);
    assert.equal(result.status === 0, scenario === 'clean', scenario);
    assert.equal(result.stdout, scenario === 'clean' ? 'merged\nchecked\n' : '', scenario);
  }
});

test('rollback stops before generation on an invalid revision or failed worktree setup', () => {
  const recipe = runbook.split('## Roll back to a verified revision')[1].split('```bash\n')[1].split('```')[0];
  const setup = `
git() {
  case "$*" in
    "rev-parse --show-toplevel") printf '/fixture\\n' ;;
    *worktree*) printf 'worktree\\n'; test "$CASE" != worktree ;;
    *rev-parse*) printf '%s\\n' "$PRIOR_REVISION" ;;
    *) return 2 ;;
  esac
}
mktemp() { printf '/temporary\\n'; }
node() {
  case "$*" in
    *--publish-instructions*) printf 'publish\\n'; test "$CASE" != publish ;;
    *--check-publish-instructions*) printf 'check\\n' ;;
    *) return 2 ;;
  esac
}
`;
  for (const [scenario, expected] of [
    ['branch', ''], ['worktree', 'worktree\n'], ['publish', 'worktree\npublish\n'], ['ok', 'worktree\npublish\ncheck\n'],
  ]) {
    const result = spawnSync('bash', ['-c', setup + recipe], { encoding: 'utf8', timeout: 5000,
      env: { CASE: scenario, PRIOR_REVISION: scenario === 'branch' ? 'main' : 'a'.repeat(40), PATH: '/usr/bin:/bin' } });
    assert.ifError(result.error);
    assert.equal(result.status === 0, scenario === 'ok', scenario);
    assert.equal(result.stdout, expected, scenario);
  }
});
