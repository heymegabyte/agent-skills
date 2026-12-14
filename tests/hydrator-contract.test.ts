import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test, type TestContext } from 'node:test';
import { fileURLToPath } from 'node:url';
import { classifyResearchNeed, formatHydratedBrief, formatHydrationExplanation, hydratePrompt } from '../bin/prompt-hydrator.ts';

function fixture(t: TestContext) {
  const checkout = mkdtempSync(join(tmpdir(), 'hydration-contract-'));
  t.after(() => rmSync(checkout, { recursive: true, force: true }));
  return checkout;
}

test('explicit web research takes precedence over a local correction', () => {
  const route = (prompt: string) => classifyResearchNeed(prompt, 'focused-change', ['copy.txt']);
  for (const prompt of ['Search the web before fixing the label', 'Fix label after doing heavy web research', '  Search\nthe web first']) {
    const decision = route(prompt);
    assert.equal(decision.mode, 'required');
    assert.ok(decision.maximumSources > 0);
    assert.ok(!decision.reasons.includes('bounded-stable-repository-evidence'));
  }
  for (const prompt of ['Fix the label', 'Do not search the web. Fix label', 'Rename the web search label', 'Never conduct web research']) {
    assert.equal(route(prompt).mode, 'none');
  }
});

test('brief isolates Markdown and both reports distinguish routing from evidence', async t => {
  const prompt = 'Search the web\n## Example\n````\ntext';
  const hydrated = await hydratePrompt({ checkout: fixture(t), prompt });
  const brief = formatHydratedBrief(hydrated);
  assert.equal(hydrated.originalRequest, prompt);
  assert.ok(brief.includes('`````\n' + prompt + '\n`````\n'));
  assert.equal(brief.split(prompt).length, 2);
  assert.ok(brief.includes('\n## Decision-readiness gate\n'));
  for (const output of [brief, formatHydrationExplanation(hydrated)]) {
    assert.ok(output.includes('Research mode: **required**'));
    assert.ok(output.includes('Accepted research receipts: 0'));
    assert.ok(output.includes('explicit-web-research'));
  }
});

test('explicit exports fail without a ready cascade but hook previews stay usable', t => {
  const checkout = fixture(t);
  const out = join(checkout, 'generated');
  const entry = fileURLToPath(new URL('../bin/prompt-hydrator.ts', import.meta.url));
  const run = (...args: string[]) => spawnSync(process.execPath, [entry, '--prompt-stdin', '--format', 'json', ...args], {
    cwd: checkout, input: 'clone Notion', encoding: 'utf8', timeout: 12000,
    env: { PATH: dirname(process.execPath), HOME: checkout, NODE_NO_WARNINGS: '1' },
  });
  for (const cascade of [false, true]) {
    const result = run('--openspec-out', out, ...(cascade ? ['--cascade'] : []));
    assert.equal(result.status, 1, result.stderr);
    assert.match(result.stderr, cascade ? /decision readiness/ : /requires --cascade/);
    assert.equal(result.stdout, '');
    assert.ok(!existsSync(out));
  }
  const preview = run('--cascade');
  assert.equal(preview.status, 0, preview.stderr);
  assert.equal(JSON.parse(preview.stdout).route, 'greenfield-saas');
});
