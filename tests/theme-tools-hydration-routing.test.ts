import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { copyFileSync, rmSync, mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { hydrationModules } from '../bin/lib/hydration-modules.mjs';
import test, { type TestContext } from 'node:test';

import { formatHydratedBrief, hydratePrompt } from '../bin/prompt-hydrator.ts';
import { validateSchemaInstance } from '../bin/validate-schema-instance.ts';

const root = join(import.meta.dirname, '..');
const fixture = JSON.parse(readFileSync(join(root, 'fixtures', 'prompt-hydration', 'operational-contract', 'theme-tools-routing.json'), 'utf8'));

const mapBytes = readFileSync(join(root, 'config', 'theme-tools-skill-map.json'));
const mapSchema = JSON.parse(readFileSync(join(root, 'schemas', 'theme-tools-skill-map.schema.json'), 'utf8'));

function checkout(t: TestContext): string {
  const path = mkdtempSync(join(tmpdir(), 'theme-tools-routing-'));
  t.after(() => rmSync(path, { recursive: true, force: true }));
  mkdirSync(join(path, 'src'), { recursive: true });
  writeFileSync(join(path, 'AGENTS.md'), '# Fixture\nUse canonical shared ownership.\n');
  writeFileSync(join(path, 'package.json'), '{"dependencies":{}}\n');
  writeFileSync(join(path, 'src', 'app.ts'), 'export const app = true;\n');
  return path;
}

test('reusable capability signals route through the canonical theme.tools map and emit a shared-owner edge', async t => {
  const hydrated = await hydratePrompt({ prompt: fixture.reusable.prompt, checkout: checkout(t), now: '2026-11-25T00:00:00.000Z' });
  assert.equal(hydrated.sharedOwnership.disposition, 'theme-tools-first');
  assert.deepEqual(hydrated.sharedOwnership.capabilityKinds, fixture.reusable.expectedKinds);
  assert.deepEqual([...hydrated.sharedOwnership.routeSkillIds].sort(), [...fixture.reusable.expectedRoutes].sort());
  for (const packageName of fixture.reusable.expectedPackages) assert.ok(hydrated.sharedOwnership.candidatePackages.includes(packageName), `missing mapped package ${packageName}`);
  assert.equal(hydrated.sharedOwnership.mappingPath, 'config/theme-tools-skill-map.json');
  const map = JSON.parse(mapBytes.toString('utf8'));
  assert.equal(hydrated.sharedOwnership.mappingVersion, map.version);
  const routes = fixture.reusable.expectedRoutes.map((id: string) => map.skills[id]);
  for (const field of ['packages', 'consumerOwns'] as const) {
    const expected = [...new Set(routes.flatMap((route: Record<string, string[]>) => route[field]))].sort();
    const output = field === 'packages' ? 'candidatePackages' : 'consumerOwns';
    assert.deepEqual(hydrated.sharedOwnership[output], expected);
  }
  assert.equal(hydrated.sharedOwnership.mappingDigest, 'sha256:' + createHash('sha256').update(mapBytes).digest('hex'));
  const request = hydrated.evidence.filter(row => row.kind === 'explicit' && row.provenance === 'user:verbatim-request');
  assert.equal(request.length, 1);
  const edge = hydrated.sharedOwnership.traceEdge;
  assert.ok(edge.evidenceIds.includes(request[0].id));
  for (const id of edge.evidenceIds) assert.ok(hydrated.evidence.some(row => row.id === id));
  const { evidenceIds, ...edgeFields } = edge;
  assert.equal(new Set(evidenceIds).size, evidenceIds.length);
  assert.deepEqual(edgeFields, {
    from: `hydration:${hydrated.hydrationId}`,
    to: 'repository:theme.tools',
    relation: 'shared-owner',
    status: 'pending-catalog-resolution',
  });
  assert.equal(hydrated.coverageMatrix.find((row) => row.dimension === 'shared-ownership')?.applicability, 'applicable');
});

test('explicit product-specific composition stays in the consumer repository', async t => {
  const hydrated = await hydratePrompt({ prompt: fixture.local.prompt, checkout: checkout(t), now: '2026-11-25T00:00:00.000Z' });
  assert.equal(hydrated.sharedOwnership.disposition, 'consumer-local');
  assert.deepEqual(hydrated.sharedOwnership.capabilityKinds, []);
  assert.deepEqual(hydrated.sharedOwnership.routeSkillIds, []);
  assert.deepEqual(hydrated.sharedOwnership.candidatePackages, []);
  assert.equal(hydrated.sharedOwnership.traceEdge.status, 'local-composition');
  assert.equal(hydrated.sharedOwnership.traceEdge.to, fixture.local.expectedOwner);
  assert.equal(hydrated.sharedOwnership.traceEdge.relation, 'product-owner');
  assert.equal(hydrated.coverageMatrix.find((row) => row.dimension === 'shared-ownership')?.applicability, 'inapplicable');
});

test('theme.tools ownership output remains schema-valid', async t => {
  const hydrated = await hydratePrompt({ prompt: fixture.reusable.prompt, checkout: checkout(t), now: '2026-11-25T00:00:00.000Z' });
  const schema = JSON.parse(readFileSync(join(root, 'schemas', 'hydrated-prompt.schema.json'), 'utf8'));
  assert.deepEqual(validateSchemaInstance(schema, hydrated), []);
});

test('the routing map schema rejects missing hydration routes and malformed identifiers', () => {
  const map = JSON.parse(mapBytes.toString('utf8'));
  assert.deepEqual(validateSchemaInstance(mapSchema, map), []);
  for (const id of fixture.reusable.expectedRoutes) {
    const copy = structuredClone(map);
    delete copy.skills[id];
    assert.ok(validateSchemaInstance(mapSchema, copy).some(issue => issue.includes(id)), id);
  }
  for (const key of ['', '../skill', 'bad route', 'a--b']) {
    const copy = structuredClone(map);
    copy.skills[key] = map.skills.paperclip;
    assert.ok(validateSchemaInstance(mapSchema, copy).length, key);
  }
});

test('the routing map schema rejects ambiguous packages and empty or duplicate guidance', () => {
  const map = JSON.parse(mapBytes.toString('utf8'));
  const id = fixture.reusable.expectedRoutes[0];
  for (const field of ['packages', 'consumerOwns', 'contributeWhen']) {
    const bad = field === 'packages'
      ? ['@theme.tools/', '@theme.tools/sdk/internal', '@theme-tools/sdk', '@theme.tools/ui', '@theme.tools/a--b']
      : ['', ' ', ' leading', 'trailing '];
    for (const value of [...bad, map.skills[id][field][0]]) {
      const copy = structuredClone(map);
      copy.skills[id][field].push(value);
      assert.ok(validateSchemaInstance(mapSchema, copy).some(issue => issue.includes(field)), field + ': ' + value);
    }
  }
});

test('mixed requests preserve shared work and keep product details local', async t => {
  const path = checkout(t);
  const mapping = JSON.parse(mapBytes.toString('utf8'));
  assert.ok(fixture.mixed.length >= 5);
  for (const { prompt, expectedKinds, expectedRoutes } of fixture.mixed) {
    const result = await hydratePrompt({ prompt, checkout: path });
    const decision = result.sharedOwnership;
    assert.deepEqual(decision.capabilityKinds, expectedKinds, prompt);
    assert.deepEqual(decision.routeSkillIds, expectedRoutes, prompt);
    assert.equal(decision.traceEdge.to, 'repository:theme.tools', prompt);
    assert.equal(decision.traceEdge.status, 'pending-catalog-resolution');
    const local = expectedRoutes.flatMap((id: string) => mapping.skills[id].consumerOwns);
    assert.deepEqual(decision.consumerOwns, [...new Set(local)].sort());
    assert.equal(result.coverageMatrix.find(row => row.dimension === 'shared-ownership')?.applicability, 'applicable');
  }
});

test('credential, usage and product-only requests do not suggest design packages', async t => {
  const path = checkout(t);
  assert.ok(fixture.nonDesign.length >= 10);
  for (const prompt of fixture.nonDesign) {
    const result = await hydratePrompt({ prompt, checkout: path });
    assert.deepEqual(result.sharedOwnership.capabilityKinds, [], prompt);
    assert.deepEqual(result.sharedOwnership.candidatePackages, [], prompt);
    assert.equal(result.sharedOwnership.traceEdge.to, fixture.local.expectedOwner, prompt);
    assert.equal(result.coverageMatrix.find(row => row.dimension === 'shared-ownership')?.applicability, 'inapplicable', prompt);
  }
});

test('the running hydrator rejects missing routes and invalid package ownership', async t => {
  const dir = checkout(t);
  for (const file of [...hydrationModules.map((name: string) => 'bin/' + name), 'schemas/theme-tools-skill-map.schema.json']) {
    mkdirSync(dirname(join(dir, file)), { recursive: true });
    copyFileSync(join(root, file), join(dir, file));
  }
  mkdirSync(join(dir, 'config'));
  const path = join(dir, 'config/theme-tools-skill-map.json');
  const { hydratePrompt: run } = await import(pathToFileURL(join(dir, 'bin/prompt-hydrator.ts')).href);
  const input = { prompt: fixture.reusable.prompt, checkout: dir };
  writeFileSync(path, mapBytes);
  assert.equal((await run(input)).sharedOwnership.disposition, 'theme-tools-first');
  for (const id of fixture.reusable.expectedRoutes) {
    const missing = JSON.parse(mapBytes.toString('utf8'));
    delete missing.skills[id];
    writeFileSync(path, JSON.stringify(missing));
    await assert.rejects(run(input), /Invalid theme.tools skill map/);
  }
  const invalid = JSON.parse(mapBytes.toString('utf8'));
  invalid.skills['10-experience-and-design-system'].packages = ['@theme.tools/ui'];
  writeFileSync(path, JSON.stringify(invalid));
  await assert.rejects(run(input), /Invalid theme.tools skill map/);
});

test('short web briefs plan shared templates without broadening host or copy work', async t => {
  const path = checkout(t);
  for (const prompt of ['Build a SaaS', 'Build a website', 'Finish browse.company', 'Create a Markdown blog page', 'Build a json-render dashboard']) {
    const result = await hydratePrompt({ prompt, checkout: path });
    assert.ok(result.sharedOwnership.routeSkillIds.includes('15-site-generation'), prompt);
    assert.match(formatHydratedBrief(result), /templates\/master-site-template/);
  }
  for (const prompt of ['Update product copy', 'Build a headless API', 'Configure hourly git backups on macos']) {
    const result = await hydratePrompt({ prompt, checkout: path });
    assert.ok(!result.sharedOwnership.routeSkillIds.includes('15-site-generation'), prompt);
  }
});
