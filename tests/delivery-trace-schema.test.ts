import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

import { compileHydratedDeliveryScope, reconcileDeliveryTrace } from '../bin/openspec-delivery-compiler.ts';
import { validateSchemaInstance } from '../bin/validate-schema-instance.ts';
import { validateDeliveryTraceInstance } from '../bin/validate-delivery-trace.ts';

const root = join(import.meta.dirname, '..');
const readJson = (path: string) => JSON.parse(readFileSync(join(root, path), 'utf8'));
const schema = readJson('schemas/delivery-trace.schema.json');
const complete = readJson('fixtures/delivery-trace/complete.json');
const validate = (value: unknown) => validateDeliveryTraceInstance(schema, value);

interface Mutation {
  id: string;
  path: string;
  operation: 'delete' | 'replace' | 'add';
  value?: unknown;
  expected: string[];
}

function mutate(source: unknown, mutation: Mutation): unknown {
  const candidate = structuredClone(source);
  const segments = mutation.path.split('.');
  let target = candidate;
  for (const segment of segments.slice(0, -1)) {
    assert.ok(target && typeof target === 'object' && Object.hasOwn(target, segment), mutation.id);
    target = (target as Record<string, unknown>)[segment];
  }
  const key = segments.at(-1)!;
  assert.ok(target && typeof target === 'object' && !Array.isArray(target));
  assert.ok(['delete', 'replace', 'add'].includes(mutation.operation));
  assert.equal(Object.hasOwn(target, key), mutation.operation !== 'add', mutation.id);
  assert.equal(Object.hasOwn(mutation, 'value'), mutation.operation !== 'delete', mutation.id);
  if (mutation.operation === 'delete') delete (target as Record<string, unknown>)[key];
  else Object.defineProperty(target, key, { value: structuredClone(mutation.value), enumerable: true });
  assert.notDeepEqual(candidate, source, mutation.id);
  return candidate;
}

test('complete requirement-to-production trace validates strictly', () => {
  assert.deepEqual(validate(complete), []);
  const result = reconcileDeliveryTrace(complete, [], schema);
  assert.equal(result.complete, true);
  assert.deepEqual(result.completion[0].missingEdges, []);
});

const negative = readJson('fixtures/delivery-trace/negative-mutations.json');
const mutations: Mutation[] = negative.mutations;
test('each negative case is named, distinct and exercises a real edge', () => {
  assert.equal(negative.schemaVersion, 1);
  assert.ok(mutations.length >= 34);
  assert.equal(new Set(mutations.map(m => m.id)).size, mutations.length);
  assert.equal(new Set(mutations.map(m => JSON.stringify(mutate(complete, m)))).size, mutations.length);
});
for (const mutation of mutations) {
  test('reject delivery mutation ' + mutation.id, () => {
    assert.match(mutation.id, /^[a-z]+(?:-[a-z]+)*$/);
    assert.ok(Array.isArray(mutation.expected) && mutation.expected.length > 0);
    assert.deepEqual(validate(mutate(complete, mutation)), mutation.expected);
  });
}

test('schema closes the root and all typed objects', () => {
  assert.equal(schema.additionalProperties, false);
  for (const [key, definition] of Object.entries<Record<string, unknown>>(schema.$defs)) {
    if (definition.type === 'object') assert.equal(definition.additionalProperties, false, key);
  }
});

test('duplicate exact records and scenario references are rejected at the expected path', () => {
  const copy = structuredClone(complete);
  copy.records.push(structuredClone(copy.records[0]));
  assert.deepEqual(validateSchemaInstance(schema, copy), ['$.records: uniqueItems']);
  copy.records.pop();
  copy.records[0].scenarioIds.push('SCN-001');
  assert.deepEqual(validateSchemaInstance(schema, copy), ['$.records[0].scenarioIds: uniqueItems']);
});

test('distinct tasks may share a definition and identical receipts regardless of property order', () => {
  const copy = structuredClone(complete);
  const second = structuredClone(copy.records[0]);
  second.recordId = 'TRACE:REQ-001:TASK-002';
  second.task.id = 'TASK-002';
  second.requirement = Object.fromEntries(Object.entries(second.requirement).reverse());
  copy.records.push(second);
  assert.deepEqual(validate(copy), []);
  second.requirement.observableBehavior = 'Conflicting behavior';
  assert.deepEqual(validate(copy), ['$.records: conflicting requirement definition: REQ-001']);
  second.requirement.observableBehavior = copy.records[0].requirement.observableBehavior;
  second.verification.receipts[0].command = 'different evidence';
  assert.ok(validate(copy).some(error => error.includes('conflicting receipt')));
  second.verification.receipts[0].id = 'VERIFY:second';
  assert.deepEqual(validate(copy), []);
  second.task.id = 'TASK-001';
  assert.ok(validate(copy).includes('$.records: duplicate task id: TASK-001'));
});

test('scenario identities are unique within a requirement and consistent across its tasks', () => {
  const scope = readJson('fixtures/delivery-trace/hydrated-scope.json');
  const requirement = scope.requirements[0];
  requirement.scenarios.push({ id: 'SCN-002', title: 'Alternate', when: 'Another case', then: 'Observed' });
  requirement.tasks.push({ ...requirement.tasks[0], id: 'TASK-002', scenarioIds: ['SCN-002'], dependencies: ['TASK-001'] });
  const { ledger } = compileHydratedDeliveryScope(scope, schema);
  assert.deepEqual(validate(ledger), []);
  ledger.records[0].task.dependencies = ['TASK-002'];
  assert.ok(validate(ledger).some(error => error.includes('dependency cycle')));
  ledger.records[0].task.dependencies = [];
  ledger.records[1].requirement.scenarios[0].id = 'SCN-001';
  ledger.records[1].scenarioIds = ['SCN-001'];
  assert.ok(validate(ledger).some(error => error.includes('conflicting scenario')));
  const copy = structuredClone(complete);
  const scenarios = copy.records[0].requirement.scenarios;
  scenarios.push({ ...scenarios[0], then: 'Conflicting outcome' });
  assert.ok(validate(copy).some(error => error.includes('duplicate scenario id')));
});

test('checked tasks require observed integration and real revisions', () => {
  const scope = readJson('fixtures/delivery-trace/hydrated-scope.json');
  const evidence = readJson('fixtures/delivery-trace/task-evidence.json');
  const { ledger } = compileHydratedDeliveryScope(scope, schema);
  const observed = reconcileDeliveryTrace(ledger, evidence, schema);
  assert.equal(observed.complete, true);
  assert.deepEqual(observed.ledger.records[0].verification, evidence[0].verification);
  assert.deepEqual(observed.ledger.records[0].integration, evidence[0].integration);
  const integration = evidence[0].integration;
  integration.integratedCommit = integration.testedTree = integration.remote.observedSha = 'pending';
  const result = reconcileDeliveryTrace(ledger, evidence, schema);
  assert.equal(result.valid, false);
  assert.equal(result.complete, false);
  assert.deepEqual(ledger.records[0].verification.receipts, []);
});
