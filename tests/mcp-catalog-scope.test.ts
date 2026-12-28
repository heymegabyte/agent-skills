import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test, { type TestContext } from 'node:test';

import { compileMcpCatalogScope } from '../bin/mcp-catalog-scope.ts';
import { compileHydratedDeliveryScope, compileMcpCatalogRequirements } from '../bin/openspec-delivery-compiler.ts';
import { hydratePrompt } from '../bin/prompt-hydrator.ts';
import { validateSchemaInstance } from '../bin/validate-schema-instance.ts';

const root = join(import.meta.dirname, '..');
const fixture = JSON.parse(readFileSync(join(root, 'fixtures', 'mcp-catalog', 'one-sentence.json'), 'utf8'));
const scopeSchema = JSON.parse(readFileSync(join(root, 'schemas', 'mcp-catalog-scope.schema.json'), 'utf8'));
const deliverySchema = JSON.parse(readFileSync(join(root, 'schemas', 'delivery-trace.schema.json'), 'utf8'));
const checkout = (t: TestContext) => {
  const path = mkdtempSync(join(tmpdir(), 'mcp-catalog-scope-'));
  t.after(() => rmSync(path, { recursive: true, force: true }));
  mkdirSync(join(path, 'src'));
  mkdirSync(join(path, 'openspec'));
  writeFileSync(join(path, 'AGENTS.md'), 'Hydrate first.'); writeFileSync(join(path, 'package.json'), '{"dependencies":{}}');
  return path;
};

test('one-sentence MCP catalog request expands into complete schema-valid domain scope', () => {
  const catalog = compileMcpCatalogScope(fixture.prompt, ['ev-explicit']);
  assert.deepEqual(validateSchemaInstance(scopeSchema, catalog), []);
  assert.equal(catalog.applicability, 'applicable');
  for (const capability of fixture.requiredCapabilities) assert.ok(catalog.capabilities.includes(capability), capability);
  for (const quality of fixture.requiredOperationalQualities) assert.ok(catalog.operationalQualities.includes(quality), quality);
  assert.equal(catalog.accountsAndIntegrations.applicability, 'applicable');
  assert.equal(catalog.requirements.length, fixture.requiredCapabilities.length);
  assert.ok(catalog.requirements.every((requirement) => requirement.observableBehavior && requirement.acceptanceCriteria.length >= 2 && requirement.evidenceIds.length));
  assert.equal(catalog.records[0].status, 'selection-pending');
});

test('catalog scope compiles into queryable proposed delivery requirements without claiming selected MCP execution', () => {
  const catalog = compileMcpCatalogScope(fixture.prompt, ['ev-explicit']);
  const requirements = compileMcpCatalogRequirements(catalog);
  const bundle = compileHydratedDeliveryScope({ changeId: 'mcp-catalog', title: 'MCP catalog', summary: fixture.prompt, sourceRevision: '1'.repeat(40), architectIdentity: 'codex-architect', evidenceIds: ['ev-explicit'], requirements }, deliverySchema);
  assert.equal(bundle.ledger.records.length, fixture.requiredCapabilities.length);
  assert.ok(bundle.ledger.records.every((record: { implementation: { state: string }; verification: { status: string } }) => record.implementation.state === 'proposed' && record.verification.status === 'unverified'));
  assert.match(bundle.artifacts.find((artifact) => artifact.kind === 'spec')!.content, /MCP catalog discovery/);
  assert.equal(catalog.records.length, 1, 'task 5.3 records selection scope only; per-MCP records remain task 5.4');
});

test('Prompt Hydration exposes the catalog domain inventory and keeps non-catalog requests inapplicable', async t => {
  const hydrated = await hydratePrompt({ prompt: fixture.prompt, checkout: checkout(t), now: '2026-11-25T00:00:00.000Z' });
  assert.deepEqual(validateSchemaInstance(scopeSchema, hydrated.domainInventory.mcpCatalog), []);
  assert.equal(hydrated.domainInventory.mcpCatalog.applicability, 'applicable');
  assert.ok(hydrated.domainInventory.mcpCatalog.capabilities.includes('installation-guidance'));
  assert.ok(hydrated.domainInventory.mcpCatalog.records.length);
  const narrow = await hydratePrompt({ prompt: 'Fix the header hover color', checkout: checkout(t), now: '2026-11-25T00:00:00.000Z' });
  assert.deepEqual(validateSchemaInstance(scopeSchema, narrow.domainInventory.mcpCatalog), []);
  assert.deepEqual(compileMcpCatalogRequirements(narrow.domainInventory.mcpCatalog), []);
  assert.equal(narrow.domainInventory.mcpCatalog.applicability, 'not-applicable');
  assert.deepEqual(narrow.domainInventory.mcpCatalog.capabilities, []);
});

test('both catalog variants link each requirement and task exactly once', () => {
  for (const [prompt, accounts] of [[fixture.prompt, true], ['Build an MCP catalog', false]] as const) {
    const scope = compileMcpCatalogScope(prompt, ['ev-explicit']);
    assert.deepEqual(validateSchemaInstance(scopeSchema, scope), []);
    assert.equal(scope.capabilities.includes('accounts-integrations'), accounts);
    const ids = scope.requirements.map(item => item.requirementId);
    assert.deepEqual(scope.records[0].scopeRequirementIds, ids);
    assert.deepEqual(scope.requirements.map(item => item.capability), scope.capabilities);
    const compiled = compileMcpCatalogRequirements(scope);
    assert.deepEqual(compiled.map(item => item.id), ids);
    const tasks = compiled.flatMap(item => item.tasks.map(task => task.id));
    assert.deepEqual(tasks, scope.requirements.map(item => item.taskId));
    assert.equal(new Set(tasks).size, ids.length);
    scope.capabilities.reverse();
    scope.requirements.reverse();
    scope.operationalQualities.reverse();
    assert.deepEqual(validateSchemaInstance(scopeSchema, scope), []);
  }
});

test('an unrelated request cannot retain catalog work', () => {
  const empty = compileMcpCatalogScope('Fix a header', []);
  const full = compileMcpCatalogScope(fixture.prompt, ['ev-explicit']);
  for (const field of ['capabilities', 'requirements', 'operationalQualities', 'records', 'accountsAndIntegrations'] as const) {
    assert.ok(validateSchemaInstance(scopeSchema, { ...empty, [field]: full[field] }).length, field);
  }
  assert.ok(validateSchemaInstance(scopeSchema, { ...empty, applicability: 'applicable' }).length);
});

test('coverage loss and contradictory account decisions fail independently', () => {
  for (const prompt of [fixture.prompt, 'Build an MCP catalog']) {
    const scope = compileMcpCatalogScope(prompt, ['ev-explicit']);
    for (const field of ['capabilities', 'requirements', 'operationalQualities', 'records'] as const) {
      for (let index = 0; index < scope[field].length; index++) {
        const copy = structuredClone(scope);
        copy[field].splice(index, 1);
        assert.ok(validateSchemaInstance(scopeSchema, copy).length, field + index);
      }
    }
    for (const requirement of scope.requirements) {
      const copy = structuredClone(scope);
      const entry = copy.requirements.find(item => item.capability === requirement.capability)!;
      entry.capability = entry.capability === 'discovery' ? 'categories' : 'discovery';
      assert.ok(validateSchemaInstance(scopeSchema, copy).length, requirement.capability);
    }
    const accounts = structuredClone(scope);
    accounts.accountsAndIntegrations.applicability = scope.capabilities.includes('accounts-integrations')
      ? 'inapplicable' : 'applicable';
    assert.ok(validateSchemaInstance(scopeSchema, accounts).length);
    const short = structuredClone(scope);
    short.records[0].scopeRequirementIds.pop();
    assert.ok(validateSchemaInstance(scopeSchema, short).length);
  }
});

test('requirements and pending selections reject unusable observations', () => {
  const catalog = compileMcpCatalogScope(fixture.prompt, ['ev-explicit']);
  for (const patch of [
    { observableBehavior: '  ' }, { acceptanceCriteria: ['single'] }, { acceptanceCriteria: ['a', 'a'] },
    { acceptanceCriteria: ['a', '\t'] }, { evidenceIds: [' '] }, { evidenceIds: ['ev', 'ev'] },
    { taskId: 'TASK-MCP-invalid' }, { requirementId: 'REQ-MCP-invalid' },
  ]) {
    const copy = structuredClone(catalog);
    Object.assign(copy.requirements[0], patch);
    assert.ok(validateSchemaInstance(scopeSchema, copy).length, JSON.stringify(patch));
  }
  const selection = catalog.records[0];
  for (const records of [
    [selection, { ...selection, selectionId: 'MCP-SELECTION-123456789abc' }],
    [{ ...selection, status: 'executed' }],
    [{ ...selection, scopeRequirementIds: selection.scopeRequirementIds.map(() => selection.scopeRequirementIds[0]) }],
  ]) assert.ok(validateSchemaInstance(scopeSchema, { ...catalog, records }).length);
});

test('basic scope cannot silently substitute account work or an unrelated quality', () => {
  const scope = compileMcpCatalogScope('MCP catalog', ['ev-explicit']);
  const substituted = structuredClone(scope);
  substituted.capabilities[0] = 'accounts-integrations';
  assert.ok(validateSchemaInstance(scopeSchema, substituted).length);
  const blank = structuredClone(scope);
  blank.accountsAndIntegrations.basis = ' ';
  assert.ok(validateSchemaInstance(scopeSchema, blank).length);
  for (const quality of scope.operationalQualities) {
    const copy = structuredClone(scope);
    copy.operationalQualities.push('additional-quality');
    assert.deepEqual(validateSchemaInstance(scopeSchema, copy), []);
    copy.operationalQualities.splice(copy.operationalQualities.indexOf(quality), 1);
    assert.ok(validateSchemaInstance(scopeSchema, copy).length, quality);
  }
});

test('unrelated mentions and explicit exclusions do not create a catalog project', async t => {
  const path = checkout(t);
  for (const prompt of [
    'Build a product catalog. Check the MCP transport.',
    'Fix MCP authentication and update the clothing catalog',
    'Use MCP to query the book catalog',
    'Do not build an MCP catalog. Fix the header.',
    'Keep the inventory page without an MCP catalog',
    'Do not create a catalog of MCP servers',
    'Skip the MCP catalog and fix the header',
  ]) {
    const scope = (await hydratePrompt({ prompt, checkout: path })).domainInventory.mcpCatalog;
    assert.equal(scope.applicability, 'not-applicable', prompt);
    assert.deepEqual(compileMcpCatalogRequirements(scope), []);
    assert.deepEqual(scope.records, []);
    assert.deepEqual(validateSchemaInstance(scopeSchema, scope), []);
  }
});

test('catalog subject and account scope are evaluated independently', () => {
  for (const [prompt, accounts] of [
    ['Build a catalog of MCP servers with submissions', true],
    ['Create a searchable catalog of MCPs', false],
    ['Build an MCP server catalogue for contributors', true],
    ['Build a Model Context Protocol catalog with sign-in', true],
    ['Build an MCP catalog without accounts or integrations', false],
    ['Create an MCP catalog with no sign-in', false],
    ['Fix billing accounts. Build an MCP catalog', false],
    ['Build an MCP catalog. Add moderator accounts.', true],
    ['Build an MCP catalog. Fix the unrelated billing accounts.', false],
    ['Create an MCP catalog with contributor sign-in but without external integrations', true],
    ['Build an MCP catalog without submissions or moderation', false],
    ['Build an MCP catalog with login', true],
    ['Build a catalog of verified MCP servers with no user accounts', false],
  ] as const) {
    const scope = compileMcpCatalogScope(prompt, ['ev-explicit']);
    assert.equal(scope.applicability, 'applicable', prompt);
    assert.equal(scope.capabilities.includes('accounts-integrations'), accounts, prompt);
    assert.equal(scope.accountsAndIntegrations.applicability, accounts ? 'applicable' : 'inapplicable', prompt);
    assert.deepEqual(validateSchemaInstance(scopeSchema, scope), []);
    assert.equal(scope.records[0].status, 'selection-pending');
  }
});

test('proposed tasks carry observable acceptance criteria for each capability', () => {
  const scope = compileMcpCatalogScope(fixture.prompt, ['ev-explicit']);
  const tasks = compileMcpCatalogRequirements(scope).flatMap(requirement => requirement.tasks);
  assert.deepEqual(tasks.map(task => task.acceptanceCriteria), scope.requirements.map(item => item.acceptanceCriteria));
  const criteria = tasks.flatMap(task => task.acceptanceCriteria);
  assert.equal(new Set(criteria).size, criteria.length);
  for (const text of criteria) assert.doesNotMatch(text, /controlled product scenario|states applicable to/);
  for (const [name, pattern] of [['search-filter', /URL/], ['deduplication', /duplicate/], ['moderation', /decision/]] as const) {
    assert.match(scope.requirements.find(row => row.capability === name)!.acceptanceCriteria.join(' '), pattern);
  }
});
