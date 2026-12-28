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

test('publication must identify a package in the task scope', () => {
  const ledger = structuredClone(complete);
  const { task, delivery } = ledger.records[0];
  delivery.release.package = '@theme.tools/ui-extra';
  assert.ok(validate(ledger).some(error => error.includes('release.package')));
  task.packages.push(delivery.release.package);
  assert.deepEqual(validate(ledger), []);
  task.packages = ['repository-local'];
  assert.deepEqual(validate(ledger), []);
  for (const name of ['repository-local', 'pending']) {
    delivery.release.package = name;
    assert.ok(validate(ledger).some(error => error.includes('release.package')));
  }
});

test('a new observation cannot discard a pending consumer or replace an adopted one', () => {
  const ledger = structuredClone(complete);
  const { task, delivery } = ledger.records[0];
  const observed = structuredClone(delivery);
  delivery.consumers.push({ ...delivery.consumers[0], id: 'CONSUMER:second', status: 'pending' });
  const apply = () => reconcileDeliveryTrace(ledger, [{ taskId: task.id, delivery: observed }], schema);
  const dropped = apply();
  assert.equal(dropped.complete, false);
  assert.equal(dropped.valid, false);
  assert.deepEqual(dropped.ledger, ledger);
  assert.ok(dropped.errors.some(error => error.includes('CONSUMER:second')));
  observed.consumers.unshift({ ...observed.consumers[0], id: 'CONSUMER:second' });
  assert.equal(apply().complete, true);
  observed.consumers[1].id = 'CONSUMER:other';
  assert.equal(apply().valid, false);
});

test('the compiler placeholder can resolve to a named consumer', () => {
  const scope = readJson('fixtures/delivery-trace/hydrated-scope.json');
  const task = scope.requirements[0].tasks[0];
  task.releaseRequired = true;
  const { ledger } = compileHydratedDeliveryScope(scope, schema);
  const delivery = structuredClone(ledger.records[0].delivery);
  delivery.consumers[0].id = 'CONSUMER:real';
  const result = reconcileDeliveryTrace(ledger, [{ taskId: task.id, delivery }], schema);
  assert.equal(result.valid, true);
  assert.equal(result.complete, false);
  assert.equal(result.ledger.records[0].delivery.consumers[0].id, 'CONSUMER:real');
});

test('an adoption receipt cannot use the compiler pending lockfile', () => {
  const ledger = structuredClone(complete);
  const { task, delivery } = ledger.records[0];
  delivery.consumers[0].lockfilePath = `pending/${task.id}.lock`;
  assert.ok(validate(ledger).some(error => error.includes('lockfile path')));
});

test('null Git revisions cannot close an otherwise complete delivery', () => {
  const zero = '0'.repeat(40);
  const scope = readJson('fixtures/delivery-trace/hydrated-scope.json');
  const { ledger } = compileHydratedDeliveryScope(scope, schema);
  const evidence = readJson('fixtures/delivery-trace/task-evidence.json');
  const integration = evidence[0].integration;
  integration.integratedCommit = integration.testedTree = integration.remote.observedSha = zero;
  const result = reconcileDeliveryTrace(ledger, evidence, schema);
  assert.equal(result.complete, false);
  assert.equal(result.valid, false);
  assert.deepEqual(result.ledger, ledger);
  assert.deepEqual(result.errors, [
    '$.records[0].integration.integratedCommit: pattern',
    '$.records[0].integration.testedTree: pattern',
    '$.records[0].integration.remote.observedSha: pattern',
  ]);

  const revision = zero.slice(1) + '1';
  integration.integratedCommit = integration.testedTree = integration.remote.observedSha = revision;
  assert.equal(reconcileDeliveryTrace(ledger, evidence, schema).complete, true);
});

test('source and consumer revisions cannot use the null Git object ID', () => {
  const trace = structuredClone(complete);
  trace.sourceRevision = trace.records[0].delivery.consumers[0].integratedCommit = '0'.repeat(40);
  assert.deepEqual(validate(trace), [
    '$.sourceRevision: pattern',
    '$.records[0].delivery.consumers[0].integratedCommit: pattern',
  ]);
  assert.equal(reconcileDeliveryTrace(trace, [], schema).complete, false);
});
