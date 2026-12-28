import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parse } from 'jsonc-parser';
import { validateSchemaInstance } from '../bin/lib/schema-instance.mjs';

const registry = new URL('../control-plane/sites.jsonc', import.meta.url);
const errors = [];
const config = parse(readFileSync(registry, 'utf8'), errors, { allowTrailingComma: true });
const schema = JSON.parse(readFileSync(new URL('./sites.schema.json', registry), 'utf8'));
const validate = value => validateSchemaInstance(schema, value);

test('the local site registry resolves its editor schema and validates offline', () => {
  assert.deepEqual(errors, []);
  assert.equal(config.$schema, './sites.schema.json');
  assert.deepEqual(validate(config), []);
  assert.deepEqual(validate({}), []);
  assert.deepEqual(validate({ sites: [{ domain: 'example.org', aliases: ['www.example.org'] }] }), []);
});

test('registry authoring catches misspellings and malformed lookup fields', () => {
  for (const value of [
    { defaults: { repoRoot: [] } },
    { defaults: { repoRoots: 'repo' } },
    { sites: [{ domain: 'example.org', alias: [] }] },
    { sites: [{ domain: 'example.org', aliases: [1] }] },
    { sites: [{ domain: 'example.org', aliases: ['www.example.org', 'www.example.org'] }] },
    { sites: [{ domain: 'example.org', dnsStatus: 'acive' }] },
    { sites: [{ domain: 'example.org', healthPath: 'health' }] },
  ]) assert.ok(validate(value).length, JSON.stringify(value));
});

test('pending sites explicitly identify a live verification URL', () => {
  const site = { domain: 'example.org', dnsStatus: 'pending-provider' };
  const check = extra => validate({ sites: [{ ...site, ...extra }] });
  assert.ok(check({}).length);
  assert.ok(check({ liveUrl: 'https://' }).length);
  assert.ok(check({ liveUrl: 'https://bad host/' }).length);
  assert.deepEqual(check({ liveUrl: 'https://worker.team.workers.dev' }), []);
  assert.deepEqual(check({ dnsStatus: 'active' }), []);
});
