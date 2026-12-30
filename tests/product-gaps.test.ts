import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test, type TestContext } from 'node:test';
import { auditProductGaps, formatHydratedBrief, hydratePrompt } from '../bin/prompt-hydrator.ts';

function project(t: TestContext) {
  const checkout = mkdtempSync(join(tmpdir(), 'product-gaps-'));
  t.after(() => rmSync(checkout, { recursive: true, force: true }));
  writeFileSync(join(checkout, 'package.json'), '{}');
  writeFileSync(join(checkout, 'AGENTS.md'), 'Fixture');
  return checkout;
}

const prompt = 'Build a SaaS application';

test('an empty scaffold leaves every product verification outstanding', async (t) => {
  const checkout = project(t);
  for (const dir of ['src/features/settings', 'src/plugins', 'e2e', 'openspec'])
    mkdirSync(join(checkout, dir), { recursive: true });
  for (const file of [
    'theme.tools.json',
    'wrangler.jsonc',
    'playwright.config.ts',
    'vitest.config.ts',
  ])
    writeFileSync(join(checkout, file), '{}');
  const hydrated = await hydratePrompt({ checkout, prompt });
  const audit = hydrated.productAudit;
  assert.equal(audit.scannedSurfaces.length, 9);
  assert.deepEqual(
    audit.missingOrIncompleteSurfaces.map((row) => row.surface),
    audit.scannedSurfaces,
  );
  assert.ok(audit.missingOrIncompleteSurfaces.every((row) => row.status === 'partial'));
  const brief = formatHydratedBrief(hydrated);
  assert.doesNotMatch(brief, /No gaps detected|Auto-Included in Scope|specialists convened/);
  assert.match(brief, /wrangler\.jsonc/);
  assert.match(brief, /vitest\.config\.ts/);
});

test('Playwright configuration and unit coverage are independent leads', (t) => {
  const checkout = project(t);
  writeFileSync(join(checkout, 'playwright.config.mjs'), 'export default {}');
  const audit = () => auditProductGaps(checkout, prompt).missingOrIncompleteSurfaces;
  const status = (pattern: RegExp) => audit().find((row) => pattern.test(row.surface))?.status;
  assert.equal(status(/Browser Run/), 'partial');
  assert.equal(status(/Unit Test Coverage/), 'missing');
  writeFileSync(join(checkout, 'vite.config.ts'), 'export default {}');
  assert.equal(status(/Unit Test Coverage/), 'partial');
  assert.equal(status(/Settings/), 'missing');
});

test('focused work does not create unrelated feature plans', async (t) => {
  const checkout = project(t);
  const api = await hydratePrompt({ checkout, prompt: 'Add an API endpoint for backend reports' });
  assert.deepEqual(api.productAudit.scannedSurfaces, []);
  assert.deepEqual(api.productAudit.categoricalAspects, []);
  const settings = await hydratePrompt({ checkout, prompt: 'Add a settings panel' });
  assert.deepEqual(settings.productAudit.scannedSurfaces, ['Settings & Preferences']);
  assert.equal(
    settings.coverageMatrix.find((row) => row.dimension === 'screens-and-components')
      ?.applicability,
    'applicable',
  );
});

test('deployment review applies independently of local Wrangler detection', async (t) => {
  const checkout = project(t);
  mkdirSync(join(checkout, 'wrangler.toml'));
  const compile = () => hydratePrompt({ checkout, prompt: 'Deploy a Cloudflare Worker' });
  const pending = await compile();
  const operations = pending.decisionReadiness.requirements.find(
    (row) => row.domain === 'operations-and-cloudflare',
  );
  assert.equal(operations?.required, true);
  assert.equal(operations?.status, 'pending-research');
  assert.equal(pending.swarmExecutionPlan.finishLineContract.cloudflareConfigured, 'unverified');
  writeFileSync(join(checkout, 'wrangler.json'), '{}');
  const detected = await compile();
  assert.equal(
    detected.swarmExecutionPlan.finishLineContract.cloudflareConfigured,
    'detected-not-loaded',
  );
  assert.notEqual(detected.hydrationId, pending.hydrationId);
});

test('a framework dependency alone cannot verify a configuration file', async (t) => {
  const checkout = project(t);
  writeFileSync(join(checkout, 'package.json'), '{"dependencies":{"hono":"4.0.0"}}');
  const result = await hydratePrompt({ checkout, prompt });
  assert.equal(result.swarmExecutionPlan.finishLineContract.cloudflareConfigured, 'unverified');
  assert.ok(
    result.decisionReadiness.requirements.find((row) => row.domain === 'operations-and-cloudflare')
      ?.required,
  );
});

test('marker changes affect planning identity without claiming content verification', async (t) => {
  const checkout = project(t);
  const compile = () => hydratePrompt({ checkout, prompt });
  const before = await compile();
  const marker = join(checkout, 'playwright.config.ts');
  writeFileSync(marker, 'export default {}');
  const after = await compile();
  assert.notEqual(after.hydrationId, before.hydrationId);
  assert.equal((await compile()).hydrationId, after.hydrationId);
  assert.equal(after.decisionReadiness.architectureReady, false);
});

test('product delivery includes observable outcomes on new and resumed work', async (t) => {
  const checkout = project(t);
  for (const prompt of ['Finish browse.company', 'Complete projectsites.dev', 'Build a SaaS application', 'Build a CRM app']) {
    const hydrated = await hydratePrompt({ checkout, prompt });
    const brief = formatHydratedBrief(hydrated);
    for (const marker of ['fresh session', 'two consecutive', 'net-new', 'json-render', 'Svix', 'Nango', 'Activepieces'])
      assert.ok(brief.includes(marker), prompt + ' missing ' + marker);
  }
  for (const prompt of ['Fix browse.company footer', 'Finish the README', 'Finish README.md', 'Improve the app footer', 'Build a headless SaaS API only']) {
    const brief = formatHydratedBrief(await hydratePrompt({ checkout, prompt }));
    assert.ok(!brief.includes('two consecutive visual'), prompt);
  }
});
