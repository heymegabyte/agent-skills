import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import test from 'node:test';
import { validateSchemaInstance } from '../bin/validate-schema-instance.ts';

const root = new URL('../', import.meta.url);
const read = path => JSON.parse(readFileSync(new URL(path, root), 'utf8'));
const schema = read('.claude-plugin/plugin.schema.json');
const plugin = read('.claude-plugin/plugin.json');

test('shipped Claude manifest agrees with package metadata', () => {
  assert.deepEqual(validateSchemaInstance(schema, plugin), []);
  assert.equal(plugin.version, read('package.json').version);
  assert.equal(read('package.json').license, 'SEE LICENSE IN LICENSE');
  assert.equal(readFileSync(new URL('LICENSE', root), 'utf8').split('\n')[0], 'The ' + plugin.license + ' License');
});

test('every declared component resolves to its expected file', () => {
  const paths = [...plugin.skills.map(dir => dir + '/SKILL.md'), ...plugin.outputStyles, ...(plugin.agents ?? [])];
  for (const path of paths) assert.ok(statSync(new URL(path, root)).isFile(), path);
});

for (const [field, values] of Object.entries({
  name: ['trailing-', 'two--parts', 'upperCase', 'x'.repeat(65)],
  author: ['Author', {}, { name: '  ' }, { name: 'Author', url: 'missing-scheme' }],
  version: ['1.02.3', '1.0', '1.0.0-beta'],
  description: [' '.repeat(20), 'x'.repeat(1025)],
  keywords: [['tag', 'tag'], ['  ']],
  skills: [[], ['.'], ['./one', './one'], ['bare'], ['./nested/../skill'], ['./two//parts'], ['./a/']],
  agents: [['./agents/one.txt'], ['./agents/two.md', './agents/two.md']],
  outputStyles: [[], ['style.md'], ['./styles/one.json'], ['./styles/one.md', './styles/one.md']],
  strict: [true],
  monitors: ['./monitors.json'],
})) test('reject malformed ' + field, () => {
  for (const value of values) {
    const errors = validateSchemaInstance(schema, { ...plugin, [field]: value });
    assert.ok(errors.some(error => error.startsWith('$.' + field)), JSON.stringify(value));
  }
});

test('output style array is required by the package inventory', () => {
  const copy = structuredClone(plugin);
  delete copy.outputStyles;
  assert.deepEqual(validateSchemaInstance(schema, copy), ['$.outputStyles: required']);
});

test('single-character names and legitimate additional component paths remain valid', () => {
  const copy = { ...plugin, name: 'x', version: '0.0.0', agents: ['./agents/one.md'], skills: ['./nested/foo-bar'] };
  assert.deepEqual(validateSchemaInstance(schema, copy), []);
});

const marketplaceSchema = read('.claude-plugin/marketplace.schema.json');
const marketplace = read('.claude-plugin/marketplace.json');
const [entry] = marketplace.plugins;
const checkMarketplace = overrides => validateSchemaInstance(marketplaceSchema, { ...marketplace, ...overrides });

test('local marketplace publishes the root plugin and its release description', () => {
  assert.deepEqual(checkMarketplace({}), []);
  assert.deepEqual(checkMarketplace({ owner: { name: 'Owner', email: 'owner@example.org' } }), []);
  assert.equal(marketplace.plugins.length, 1);
  assert.equal(entry.name, plugin.name);
  assert.equal(entry.description, plugin.description);
  assert.equal(entry.source, './');
});

test('marketplace and plugin names use the release profile', () => {
  for (const name of ['x', 'a-b', '1'.repeat(64), '', '  ', 'a--b', '-a', 'a-', 'A', 'x'.repeat(65)]) {
    const valid = !validateSchemaInstance(schema, { ...plugin, name }).length;
    assert.equal(!checkMarketplace({ name }).length, valid, name);
    assert.equal(!checkMarketplace({ plugins: [{ ...entry, name }] }).length, valid, name);
  }
});

test('marketplace has one root entry and rejects malformed publication data', () => {
  const invalid = [
    [{ plugins: [] }, '$.plugins: minItems'],
    [{ plugins: [entry, { ...entry, name: 'other' }] }, '$.plugins: maxItems'],
    [{ owner: { name: 'Owner', email: 'invalid' } }, '$.owner.email'],
    [{ owner: { name: '  ' } }, '$.owner.name'],
    [{ owner: { name: 'Owner', typo: true } }, '$.owner.typo'],
    [{ metadata: { descripton: 'misspelled' } }, '$.metadata.descripton'],
    [{ metadata: { description: '  ' } }, '$.metadata.description'],
  ];
  for (const [overrides, path] of invalid) {
    assert.ok(checkMarketplace(overrides).some(error => error.startsWith(path)), path);
  }
});

test('marketplace entry guards its source, description and allowed keys', () => {
  for (const [field, value] of [['source', '../'], ['source', './other'], ['description', ' '.repeat(16)],
    ['description', 'x'.repeat(1025)], ['descripton', 'typo']]) {
    const errors = checkMarketplace({ plugins: [{ ...entry, [field]: value }] });
    assert.ok(errors.some(error => error.startsWith('$.plugins[0].' + field)), field);
  }
  assert.ok(checkMarketplace({ plugins: [{ name: entry.name, source: './' }] }).includes('$.plugins[0].description: required'));
});

test('Claude resolves the packaged TypeScript server without runtime package installation', () => {
  assert.equal(plugin.lspServers, './.claude-plugin/.lsp.json');
  assert.deepEqual(read(plugin.lspServers).typescript, {
    command: 'vtsls',
    args: ['--stdio'],
    extensionToLanguage: { '.ts': 'typescript', '.tsx': 'typescriptreact' },
  });
});

test('the release profile requires the packaged server path', () => {
  const copy = { ...plugin };
  delete copy.lspServers;
  assert.ok(validateSchemaInstance(schema, copy).includes('$.lspServers: required'));
  for (const path of ['../other.json', './.lsp.json', null]) {
    assert.ok(validateSchemaInstance(schema, { ...plugin, lspServers: path }).length);
  }
});

test('Cloudflare uses explicit HTTP transport without embedded credentials', () => {
  assert.deepEqual(read('.mcp.json').mcpServers['cloudflare-api'], {
    type: 'http',
    url: 'https://mcp.cloudflare.com/mcp',
  });
});
