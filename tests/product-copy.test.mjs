import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const guide = readFileSync(
  new URL('../06-build-and-slice-loop/microcopy-library.md', import.meta.url),
  'utf8',
);
function block(language) {
  const body = guide.split('```' + language + '\n')[1]?.split('\n```')[0];
  assert.ok(body, 'missing ' + language + ' example');
  return body;
}
const dictionary = JSON.parse(block('json'));
const { translator, saveMessage } = await import(
  'data:text/javascript,' + encodeURIComponent(block('js'))
);
const t = translator(dictionary);

test('all 11 families render from the published dictionary', () => {
  const inputs = {
    name: 'Remy',
    provider: 'Acme',
    service: 'Calendar',
    maxSize: '5 MB',
    key: 'Ctrl + C',
    minutes: 10,
    count: 3,
  };
  assert.equal(Object.keys(dictionary).length, 11);
  for (const [group, entries] of Object.entries(dictionary)) {
    for (const key of Object.keys(entries)) {
      const result = t(group, key, inputs);
      assert.ok(result.trim());
      assert.doesNotMatch(result, /{{|}}/);
    }
  }
  assert.equal(t('buttons', 'confirm'), 'Confirm');
  assert.equal(t('buttons', 'delete'), 'Delete project');
});

test('interpolation is literal, single pass and repeatable', () => {
  const render = translator({ team: { invite: '{{name}} / {{name}}' } });
  const name = "$& $' {{key}} <em>Lee</em>";
  assert.equal(render('team', 'invite', { name, key: 'x' }), name + ' / ' + name);
  for (const vars of [{}, Object.create({ name }), { name: ' ' }, { name: null }]) {
    assert.throws(() => t('confirmations', 'remove_member', vars), /name/);
  }
  assert.throws(() => t('buttons', 'toString'), /Unknown/);
  assert.throws(() => t('constructor', 'name'), /Unknown/);
});

test('bulk confirmation requires a positive integer and English number formatting', () => {
  assert.equal(t('confirmations', 'bulk_delete', { count: 1 }), 'Items to delete permanently — 1');
  assert.match(t('confirmations', 'bulk_delete', { count: 1234 }), /1,234/);
  for (const count of [0, -1, 0.5, '3', Infinity, Number.MAX_SAFE_INTEGER + 1]) {
    assert.throws(() => t('confirmations', 'bulk_delete', { count }), /count/);
  }
});

test('only a confirmed save announces success', () => {
  assert.equal(saveMessage(t, 'saved'), 'Changes saved.');
  assert.equal(saveMessage(t, 'saving'), t('loading', 'saving'));
  assert.equal(saveMessage(t, 'queued'), t('loading', 'queued'));
  assert.equal(saveMessage(t, 'conflict'), t('errors', 'conflict'));
  assert.equal(saveMessage(t, 'idle'), '');
  for (const state of ['timeout', 'unknown', 'constructor', undefined]) {
    assert.match(saveMessage(t, state), /Check.*before/i);
  }
});
