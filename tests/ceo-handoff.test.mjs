import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const file = fileURLToPath(new URL('../bin/estate-ceo-command-router.ts', import.meta.url));
const surfaces = ['agent_chat', 'conference_room', 'issue_comment', 'issue_create'];
const cases = {
  blog_publishing: 'Publish a blog post',
  theme_tools_convergence: 'Migrate shared logic to theme.tools',
  finops_quota_sitrep: 'Check our remaining budget',
  security_seo_a11y_audit: 'Review accessibility',
  openspec_architecture_roadmap: 'Prepare an OpenSpec roadmap',
  general_executive_directive: 'Coordinate the next step',
};

test('classification cannot run migrations, read databases or log prompt previews', () => {
  assert.doesNotMatch(readFileSync(file, 'utf8'), /child_process|node:fs|createRequire|promptPreview|queryLiveControlPlaneStats/);
});

function checkReceipt(receipt, surface, archetype, issueId) {
  assert.equal(receipt.surface, surface);
  assert.equal(receipt.archetype, archetype);
  assert.equal(receipt.issueId, issueId);
  assert.equal(receipt.ok, false);
  assert.equal(receipt.ceoReplyBody, '');
  assert.deepEqual(receipt.specialistTurns, []);
  assert.equal(receipt.auditLogPath, '');
  assert.match(receipt.traceId, /^[0-9a-f-]{36}$/);
  assert.ok(Number.isFinite(Date.parse(receipt.timestamp)));
  assert.ok(receipt.durationMs >= 0);
  assert.ok(!JSON.stringify(receipt).includes('private-fixture'));
}

test('no surface receives a synthetic completion for any prompt class', async () => {
  const { executeCeoCommandRouter } = await import('../bin/estate-ceo-command-router.ts');
  const ids = new Set();
  for (const surface of surfaces) {
    for (const [archetype, prompt] of Object.entries(cases)) {
      const result = await executeCeoCommandRouter({ prompt: prompt + ' private-fixture', surface, issueId: 'MEG-1' });
      checkReceipt(result, surface, archetype, 'MEG-1');
      ids.add(result.traceId);
    }
  }
  assert.equal(ids.size, surfaces.length * Object.keys(cases).length);
});

test('each host CLI invocation yields a single unhandled JSON receipt', () => {
  for (const surface of surfaces) {
    const result = spawnSync(process.execPath, [
      '--experimental-strip-types', file, '--prompt', 'budget private-fixture', '--surface', surface, '--issue-id', '',
    ], { encoding: 'utf8', timeout: 10000 });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout.trim().split('\n').length, 1);
    checkReceipt(JSON.parse(result.stdout), surface, 'finops_quota_sitrep', null);
  }
});
