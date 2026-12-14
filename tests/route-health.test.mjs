import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

const root = join(import.meta.dirname, '..');
const check = 'bin/check-route-health.mjs';

test('missing or faulty source routers fail even without an installed database', t => {
  const dir = mkdtempSync(join(tmpdir(), 'missing-router-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  mkdirSync(join(dir, 'bin'));
  cpSync(join(root, check), join(dir, check));
  cpSync(join(root, 'bin/lib'), join(dir, 'bin/lib'), { recursive: true });
  const run = () => spawnSync(process.execPath, [check, '--ci'], {
    cwd: dir, encoding: 'utf8', env: { HOME: dir, PATH: process.env.PATH },
  });
  assert.equal(run().status, 1);
  writeFileSync(join(dir, 'bin/skill-router.py'), 'print("{}")');
  assert.equal(run().status, 1);
});

test('the checkout routes both profiles with a real temporary index', () => {
  const result = spawnSync(process.execPath, [check, '--ci'], {
    cwd: root, encoding: 'utf8', env: { ...process.env, EMDASH_ROUTER_BUDGET: '1', AGENT_SKILLS_ROOT: '/missing' },
  });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /lean.*7\/7/);
  assert.match(result.stdout, /default.*7\/7/);
});

test('the prompt hook exposes all recovery entries inside the lean shortlist', t => {
  const dir = mkdtempSync(join(tmpdir(), 'site-hook-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const result = spawnSync(process.execPath, ['bin/prompt-hydration-hook.mjs'], {
    cwd: root, encoding: 'utf8', timeout: 20000,
    input: JSON.stringify({ prompt: 'build a website for acme dental in newark nj', cwd: dir }),
    env: {
      PATH: process.env.PATH, HOME: process.env.HOME, ANTHROPIC_MODEL: 'deepseek',
      AGENT_SKILLS_ROOT: root, AGENT_SKILLS_STATE_ROOT: dir, AGENT_SKILLS_DISABLE_EMBEDDINGS: '1',
    },
  });
  assert.equal(result.status, 0, result.stderr);
  const context = JSON.parse(result.stdout).hookSpecificOutput.additionalContext;
  const section = context.split('## Skill router')[1].split('## Hydration entry support')[0];
  const entries = [...section.matchAll(/^- `([^`]+)`/gm)].map(match => match[1]);
  assert.ok(entries.length <= 15);
  for (const id of ['rules/website-build-manifest', '02-goal-and-brief',
    '16-cinematic-website-prime-directive', 'rules/website-build-doctrine',
    'rules/competitor-research', 'rules/verification-loop', 'rules/projectsites-cloudflare-first']) {
    assert.ok(entries.includes(id), id);
  }
});
