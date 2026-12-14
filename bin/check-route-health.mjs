#!/usr/bin/env node
/** Exercise the source router with no installed index or model calls. */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const prompt = 'build a website for acme dental in newark nj';
const required = [
  'rules/website-build-manifest',
  '02-goal-and-brief',
  '16-cinematic-website-prime-directive',
  'rules/website-build-doctrine',
  'rules/competitor-research',
  'rules/verification-loop',
  'rules/projectsites-cloudflare-first',
];

for (const [profile, model, budget] of [['lean', 'deepseek', 54000], ['default', '', 200000]]) {
  const dir = mkdtempSync(join(tmpdir(), 'route-health-'));
  try {
    const raw = execFileSync('python3', ['-B', join(root, 'bin/skill-router.py'), 'route', prompt, '--cwd', dir, '--offline'], {
      cwd: root, encoding: 'utf8', timeout: 5000,
      env: {
        PATH: process.env.PATH, HOME: process.env.HOME, ANTHROPIC_MODEL: model,
        AGENT_SKILLS_ROOT: root, AGENT_SKILLS_STATE_ROOT: dir, AGENT_SKILLS_DISABLE_EMBEDDINGS: '1',
      },
    });
    const result = JSON.parse(raw);
    const ids = new Set(result.selected.map(row => row.id));
    const missing = required.filter(id => !ids.has(id) || !result.shortlist.includes(id));
    if (result.fingerprint.is_website_build !== true || result.budget !== budget ||
        !Number.isInteger(result.total_tokens) || result.total_tokens <= 0 || result.total_tokens > budget ||
        result.shortlist.length > 15 || missing.length || (profile === 'lean' && !result.dropped_for_budget.length)) {
      throw new Error(`route contract failed, missing ${missing.join(', ')} at ${result.total_tokens}/${budget}`);
    }
    console.log(`${profile} route 7/7 critical references, ${result.total_tokens}/${budget} estimated tokens`);
  } catch (error) {
    console.error(`${profile} route failed: ${error.message}`);
    process.exitCode = 1;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
