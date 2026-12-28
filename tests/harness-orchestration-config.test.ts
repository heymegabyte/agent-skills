import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import test from 'node:test';

const root = join(import.meta.dirname, '..');
const contract = 'rules/evidence-gated-autonomous-orchestration.md';

test('repository-controlled harness prompts route material work to one contract', () => {
  const prompts = [
    'AGENTS.md', 'CLAUDE.md', 'CODEX.md', 'GEMINI.md', 'AMP.md', 'QODO.MD',
    'replit.md', '.cursorrules', '.windsurfrules', '.clinerules',
    '.aider-conventions.md', '.github/copilot-instructions.md', '.devin/skills/emdash/SKILL.md',
  ];
  for (const path of prompts) {
    assert.match(readFileSync(join(root, path), 'utf8'), new RegExp(contract.replaceAll('.', '\\.')),
      `${path} must route to the canonical orchestration contract`);
  }
});

test('material focused fixes cannot bypass hydration and hook failures are visible', () => {
  const run = spawnSync(process.execPath, [join(root, 'bin/prompt-hydration-hook.mjs')], {
    input: JSON.stringify({ prompt: 'fix a narrow authentication architecture bug', cwd: root }),
    encoding: 'utf8',
    timeout: 25_000,
  });
  assert.equal(run.status, 0, run.stderr);
  assert.match(run.stdout, /Mandatory execution contract/);
  assert.match(run.stdout, /evidence-gated-autonomous-orchestration/);

  const invalid = spawnSync(process.execPath, [join(root, 'bin/prompt-hydration-hook.mjs')], {
    input: '{invalid', encoding: 'utf8', timeout: 5_000,
  });
  assert.notEqual(invalid.status, 0);
  assert.match(invalid.stderr, /rejected invalid hook JSON/);
});

test('Claude hook configuration does not suppress orchestration failures', () => {
  const settings = JSON.parse(readFileSync(join(root, 'settings.json'), 'utf8'));
  const command = settings.hooks.UserPromptSubmit[0].hooks[0].command as string;
  assert.doesNotMatch(command, /\|\|\s*true/);
  assert.doesNotMatch(command, /2>\/dev\/null/);
});
