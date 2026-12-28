import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

import { compileMcpInventory, validateMcpInventory } from '../bin/mcp-inventory-compiler.ts';

const root = join(import.meta.dirname, '..');
const read = (path: string) => JSON.parse(readFileSync(join(root, path), 'utf8'));
const schema = read('schemas/mcp-inventory.schema.json');
const positive = read('fixtures/mcp-catalog/inventory-positive.json');
const negatives = read('fixtures/mcp-catalog/inventory-negative-mutations.json');

interface Mutation {
  id: string;
  path: string;
  operation: 'delete' | 'delete-array' | 'replace';
  value?: unknown;
}

function mutate(source: unknown, mutation: Mutation) {
  const result = structuredClone(source);
  const parts = mutation.path.split('.');
  const key = parts.pop()!;
  let target = result;
  for (const part of parts) {
    assert.ok(target && typeof target === 'object' && Object.hasOwn(target, part), mutation.id);
    target = (target as Record<string, unknown>)[part];
  }
  assert.ok(target && typeof target === 'object', mutation.id);
  const record = target as Record<string, unknown>;
  if (mutation.operation === 'delete') delete record[key];
  else if (mutation.operation === 'delete-array') {
    assert.ok(Array.isArray(target));
    target.splice(Number(key), 1);
  } else record[key] = mutation.value;
  return result;
}

test('one strict record exists for every selected MCP with complete traceability', () => {
  assert.deepEqual(validateMcpInventory(schema, positive), []);
  const compiled = compileMcpInventory(positive, schema);
  assert.deepEqual(compiled.selectedMcpIds, compiled.records.map((record) => record.mcpId));
  assert.equal(compiled.records[0].status.execution, 'verified');
  assert.equal(compiled.records[1].status.execution, 'unverified');
  assert.ok(compiled.records[1].unknowns.length >= 6);
});

test('omitted, incomplete, pending-selection, and falsely executable records fail', () => {
  for (const mutation of negatives.mutations) {
    const errors = validateMcpInventory(schema, mutate(positive, mutation));
    assert.ok(errors.length, `${mutation.id} unexpectedly validated`);
  }
});

test('selected-record cardinality rejects extra, duplicate, and unselected records', () => {
  const extra = structuredClone(positive); const record = structuredClone(extra.records[0]); record.mcpId = 'MCP:gamma'; extra.records.push(record);
  assert.ok(validateMcpInventory(schema, extra).some((error) => error.includes('unselected')));
  const duplicate = structuredClone(positive); duplicate.records.push(structuredClone(duplicate.records[0]));
  assert.ok(validateMcpInventory(schema, duplicate).some((error) => error.includes('duplicate') || error.includes('uniqueItems')));
});

test('selection-pending scope remains distinct from selected MCP inventory', () => {
  assert.throws(() => compileMcpInventory({ ...positive, catalogScopeId: 'MCP-SELECTION-pending' }, schema), /Selection-pending scope/);
  assert.ok(validateMcpInventory(schema, { ...positive, records: [{ selectionId: 'MCP-SELECTION-a', status: 'selection-pending', scopeRequirementIds: ['REQ-MCP-a'] }] }).length);
});

test('scope and selected IDs stay distinct in both entry points', () => {
  const pending = { ...positive, catalogScopeId: 'MCP-SELECTION-waiting' };
  assert.ok(validateMcpInventory(schema, pending).length);
  assert.throws(() => compileMcpInventory(pending, schema));
  const id = structuredClone(positive);
  id.records[0].mcpId = id.selectedMcpIds[0] = 'MCP-SELECTION-alpha';
  assert.ok(validateMcpInventory(schema, id).length);
  assert.ok(validateMcpInventory({}, id).length);
});

test('compilation preserves validation boundaries and isolates the input snapshot', () => {
  assert.throws(() => compileMcpInventory({ ...positive, schemaVersion: 2 }, schema));
  assert.throws(() => compileMcpInventory({ ...positive, stray: true }, schema));
  const input = structuredClone(positive);
  const compiled = compileMcpInventory(input, schema);
  input.records[0].metadata.name = 'Changed';
  input.selectedMcpIds.pop();
  assert.deepEqual(compiled, positive);
  const { schemaVersion, ...draft } = positive;
  assert.equal(compileMcpInventory(draft, schema).schemaVersion, schemaVersion);
  assert.ok(validateMcpInventory(schema, draft).length);
  assert.ok(validateMcpInventory({ properties: { records: { maxItems: 1 } } }, positive).length);
});

test('IDs identify one task or receipt even when object contents differ', () => {
  const input = structuredClone(positive);
  const record = input.records[0];
  record.tasks.push({ ...record.tasks[0], title: 'Duplicate task' });
  record.verification.push({ ...record.verification[0], outcome: 'fail' });
  const errors = validateMcpInventory(schema, input);
  assert.ok(errors.some(error => error.includes('tasks')));
  assert.ok(errors.some(error => error.includes('verification')));
});

test('latest live observations decide execution independently of ordering and timezone', () => {
  const input = structuredClone(positive);
  const receipts = input.records[0].verification;
  receipts[0].observedAt = '2026-11-25T00:05:00.0001Z';
  const failure = { ...receipts[0], id: 'VERIFY:failure', outcome: 'fail', observedAt: '2026-11-24T19:05:00.0002-05:00' };
  receipts.unshift(failure);
  assert.ok(validateMcpInventory(schema, input).length);
  failure.observedAt = '2026-11-25T01:05:00.00010+01:00';
  assert.ok(validateMcpInventory(schema, input).length);
  receipts.reverse();
  assert.ok(validateMcpInventory(schema, input).length);
  failure.outcome = 'unverified';
  assert.ok(validateMcpInventory(schema, input).length);
  failure.observedAt = '2026-11-25T00:05:00Z';
  assert.deepEqual(validateMcpInventory(schema, input), []);
  receipts.push({ ...failure, id: 'VERIFY:controlled', kind: 'controlled', observedAt: '2026-11-26T00:00:00Z' });
  assert.deepEqual(validateMcpInventory(schema, input), []);
});

test('a unique requirement cannot also belong to another selected record', () => {
  const input = structuredClone(positive);
  const [first, second] = input.records;
  second.uniqueRequirementIds.push(first.uniqueRequirementIds[0]);
  second.tasks[0].requirementIds.push(first.uniqueRequirementIds[0]);
  assert.ok(validateMcpInventory(schema, input).some(error => error.includes('another MCP')));
  second.uniqueRequirementIds.pop();
  second.sharedRequirementIds.push(first.uniqueRequirementIds[0]);
  input.records.reverse();
  assert.ok(validateMcpInventory(schema, input).some(error => error.includes('another MCP')));
});
