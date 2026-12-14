import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import test from 'node:test';
import { validateSchemaInstance } from '../bin/validate-schema-instance.ts';

const root = new URL('../', import.meta.url);
const read = path => JSON.parse(readFileSync(new URL(path, root), 'utf8'));
const schema = read('.claude-plugin/plugin.schema.json');
const plugin = read('.claude-plugin/plugin.json');

test('shipped Claude manifest agrees with marketplace and package metadata', () => {
  assert.deepEqual(validateSchemaInstance(schema, plugin), []);
  const entries = read('.claude-plugin/marketplace.json').plugins.filter(entry => entry.name === plugin.name);
  assert.equal(entries.length, 1);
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
