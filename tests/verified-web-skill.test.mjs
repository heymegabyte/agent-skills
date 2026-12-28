import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { editions, rewriteRenderer } from '../bin/verified-web-skill.ts';

const entry = fileURLToPath(new URL('../bin/verified-web-skill.ts', import.meta.url));

test('publication covers only the reviewed three names and exact result pins', () => {
  assert.deepEqual(Object.keys(editions), ['theme-tools', 'json-render-core', 'json-render-react']);
  assert.deepEqual(
    Object.values(editions).map((row) => row.result),
    [
      '7428f04df295baf435a64bdf8aaca353ca24c813f3d6f8d391716f449593a2c5',
      'e359c39c12a31ac20ea4643e52016f466b66e7a72a3ad20aa308e3a4e2e186e3',
      '86ead9b7a348ce90b8936060afefa397fdec12bcde5f1ea84cf566ec1f1a4bac',
    ],
  );
  assert.equal(editions['theme-tools'].source, editions['theme-tools'].result);
  for (const row of Object.values(editions)) {
    assert.match(row.source, /^[0-9a-f]{64}$/);
    assert.ok(Object.isFrozen(row));
  }
  assert.ok(Object.isFrozen(editions));
});

const doc = (slug, text) =>
  '---\nname: ' + slug + '\ndescription: Guide\n---\n\n# Scope\n\n' + text;
const marker = '## Experimental Decision-Model Composition\n';
const schema = '## Defining a Schema\nTyped schema\n';

test('schema guide keeps typed examples while excluding the evaluator', () => {
  const src = doc('core', marker + 'external example\n' + schema);
  const out = rewriteRenderer('core', src);
  assert.ok(out.startsWith('---\nname: json-render-core\ndescription: Guide\n---\n'));
  assert.match(out, /@theme[.]tools[/]ui/);
  assert.match(out, /0[.]24[.]0/);
  assert.match(out, /Do not start a model call/);
  assert.ok(out.endsWith('# Scope\n\n' + schema));
  assert.doesNotMatch(out, /external example|Experimental Decision-Model Composition/);
});

test('React guide retains the upstream example and title', () => {
  const src = doc('react', 'Catalog\n');
  const out = rewriteRenderer('react', src);
  assert.match(out, /\nname: json-render-react\n/);
  assert.ok(out.endsWith('# Scope\n\nCatalog\n'));
});

test('ambiguous edits fail even before the result is compared', () => {
  for (const text of [
    schema,
    marker,
    schema + marker,
    marker + marker + schema,
    marker + schema + schema,
  ]) {
    assert.throws(() => rewriteRenderer('core', doc('core', text)));
  }
  assert.throws(() => rewriteRenderer('core', doc('react', marker + schema)));
  assert.throws(() => rewriteRenderer('react', doc('react', '\n---\nExtra section')));
});

test('no failed input or argument is echoed to either stream', () => {
  for (const [args, input] of [
    [[], 'private-sample'],
    [['project', 'not-supported'], 'private-sample'],
    [['project', '__proto__'], 'private-sample'],
    [['project', 'theme-tools', '--replace'], 'private-sample'],
    [['project', 'theme-tools'], ''],
    [['verify', 'theme-tools'], 'private-sample'],
    [['verify', 'json-render-core'], doc('core', marker + schema)],
    [['project', 'json-render-react'], 'private-sample'.repeat(3000)],
    [['project', 'json-render-core'], doc('core', marker + schema)],
  ]) {
    const result = spawnSync(process.execPath, [entry, ...args], {
      input,
      encoding: 'utf8',
      timeout: 5000,
      env: {},
    });
    assert.equal(result.error, undefined);
    assert.equal(result.status, 1);
    assert.equal(result.stdout, '');
    assert.equal(result.stderr, 'Rejected skill input or arguments.\n');
  }
});
