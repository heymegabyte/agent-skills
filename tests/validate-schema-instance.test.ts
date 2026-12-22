import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { validateSchemaInstance as validate } from '../bin/validate-schema-instance.ts';

function schema(name: string) {
  return JSON.parse(readFileSync(new URL('../schemas/' + name + '.schema.json', import.meta.url), 'utf8'));
}

test('prompt corrections, focused plans and required domains obey the shipped choices', () => {
  const { properties, $defs } = schema('hydrated-prompt');
  assert.deepEqual(validate(properties.correction, null), []);
  assert.deepEqual(validate(properties.correction, { scope: 'request', excludedScopes: [], evidenceIds: ['proof'] }), []);
  assert.ok(validate(properties.correction, {}).length);
  const plan = { $defs, ...properties.focusedPlan };
  assert.deepEqual(validate(plan, null), []);
  assert.ok(validate(plan, {}).length);
  const rule = properties.decisionReadiness.properties.requirements.items;
  const item = { domain: 'market-and-users', required: false, status: 'not-applicable', evidenceIds: [], nextAction: 'none' };
  assert.deepEqual(validate(rule, item), []);
  assert.ok(validate(rule, { ...item, required: true }).length);
});

test('durability scenarios must occur in the order declared by the report', () => {
  const rule = schema('durability-evaluation-report').properties.scenarios.allOf[0];
  const rows = rule.prefixItems.map((item: { properties: { scenarioId: { const: string } } }) =>
    ({ scenarioId: item.properties.scenarioId.const }));
  assert.deepEqual(validate(rule, rows), []);
  assert.ok(validate(rule, rows.reverse()).length);
});

test('research identifiers and multilingual text respect code point limits', () => {
  const rule = schema('routable-research-evidence').$defs.identifier;
  assert.deepEqual(validate(rule, 'a'.repeat(128)), []);
  assert.ok(validate(rule, 'a'.repeat(129)).length);
  assert.deepEqual(validate({ minLength: 1, maxLength: 1 }, '🌍'), []);
  assert.deepEqual(validate({ maxLength: 1 }, '🌍a'), ['$: maxLength']);
});

test('alternative diagnostics are scoped and cannot erase sibling errors', () => {
  const choices = [{ minimum: 0 }, { maximum: 0 }];
  assert.ok(validate({ oneOf: choices }, 0).length);
  assert.deepEqual(validate({ oneOf: choices }, 3), []);
  assert.deepEqual(validate({ anyOf: choices }, 0), []);
  assert.deepEqual(validate({ const: 2, anyOf: [false, true], not: false }, 1), ['$: const']);
  assert.ok(validate({ not: true }, null).length);
});

test('prefixItems applies only to present positions and items starts after the prefix', () => {
  const tuple = { prefixItems: [{ type: 'string' }, false], items: false };
  assert.deepEqual(validate(tuple, []), []);
  assert.deepEqual(validate(tuple, ['ok']), []);
  assert.ok(validate(tuple, ['ok', 1]).length);
  assert.deepEqual(validate({ prefixItems: [true], items: false }, [0, 1]), ['$[1]: disallowed']);
});

test('all matching property rules apply even to explicit property names', () => {
  const rule = { properties: { abc: true }, patternProperties: { '^a': { minimum: 2 }, c$: { maximum: 4 } },
    maxProperties: 1, additionalProperties: false };
  assert.deepEqual(validate(rule, { ac: 3 }), []);
  assert.ok(validate(rule, { abc: 1 }).length);
  assert.ok(validate(rule, { ac: 5 }).length);
  assert.ok(validate(rule, { ac: 3, abc: 4 }).length);
});

test('decimal multiples, exclusive limits and signed zero follow JSON number semantics', () => {
  assert.deepEqual(validate({ multipleOf: 0.1 }, 0.3), []);
  assert.ok(validate({ multipleOf: 0.1 }, 0.31).length);
  assert.deepEqual(validate({ multipleOf: 1e-7 }, -3e-7), []);
  assert.ok(validate({ exclusiveMinimum: 1 }, 1).length);
  assert.ok(validate({ exclusiveMaximum: 2 }, 2).length);
  assert.deepEqual(validate({ enum: [0], const: 0 }, -0), []);
  assert.ok(validate({ uniqueItems: true }, [{ x: -0 }, { x: 0 }]).length);
});

test('only successful branches contribute evaluated properties and positions', () => {
  const choices = [true, { properties: { x: true } }, { properties: { y: false } }];
  const rule = { anyOf: choices, unevaluatedProperties: false };
  assert.deepEqual(validate(rule, { x: 1 }), []);
  assert.ok(validate(rule, { y: 1 }).length);
  assert.deepEqual(validate({ not: rule }, { y: 1 }), []);
  const list = { allOf: [{ prefixItems: [true] }], contains: { type: 'string' }, unevaluatedItems: false };
  assert.deepEqual(validate(list, [1, 'ok']), []);
  assert.ok(validate(list, [1, 'ok', 3]).length);
});

test('dependencies apply only when the triggering property exists', () => {
  const rule = { dependentRequired: { a: ['b'] }, dependentSchemas: { b: { properties: { c: false } } } };
  assert.deepEqual(validate(rule, { c: 1 }), []);
  assert.ok(validate(rule, { a: 1 }).length);
  assert.ok(validate(rule, { b: 0, c: 1 }).length);
});

test('recursive local references consume child values and reject loops without progress', () => {
  const rule = { properties: { child: { $ref: '#' } }, unevaluatedProperties: false };
  assert.deepEqual(validate(rule, { child: { child: {} } }), []);
  assert.ok(validate(rule, { child: { extra: 1 } }).length);
  assert.ok(validate({ $ref: '#' }, {}).length);
  assert.ok(validate({ not: { $ref: 'https://missing.invalid/schema' } }, 'x').length);
  assert.ok(validate({ $ref: '#/%ZZ' }, null).length);
  assert.deepEqual(validate({ $defs: { 'a/b': { const: 2 } }, $ref: '#/$defs/a~1b' }, 2), []);
});

test('dynamic references use the outer active resource before the local fallback', () => {
  const base = { $id: './base', $dynamicRef: '#field', $defs: { fallback: { $dynamicAnchor: 'field', const: 'local' } } };
  const schema = { $id: 'https://fixture.invalid/top', $ref: './base', $defs: {
    base, override: { $dynamicAnchor: 'field', const: 'outer' },
  } };
  assert.deepEqual(validate(schema, 'outer'), []);
  assert.ok(validate(schema, 'local').length);
  assert.deepEqual(validate(base, 'local'), []);
});

test('resource identifiers normalize empty fragments and reject named fragments', () => {
  const schema = { $id: 'https://example.org/schema#', $defs: { value: { const: 4 } }, $ref: '#/$defs/value' };
  assert.deepEqual(validate(schema, 4), []);
  assert.ok(validate(schema, 5).length);
  assert.ok(validate({ $id: 'https://example.org/schema#invalid' }, 4).length);
});
