import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const doc = readFileSync('12-media-orchestration/technical-diagramming.md', 'utf8');

function extract(input) {
  const source = doc.split('```js\n')[1]?.split('\n```')[0];
  assert.ok(source, 'Missing extraction recipe');
  const files = new Map();
  function save(name, body, options) {
    assert.equal(options.flag, 'wx');
    assert.ok(!files.has(name));
    files.set(name, body);
  }
  const run = new Function('readFileSync', 'writeFileSync', source.replace(/^import .*$/gm, ''));
  run(() => input, save);
  return files;
}

test('the text view fits narrow terminals using only printable ASCII', () => {
  const rows = doc.split('```text\n')[1]?.split('\n```')[0].split('\n');
  assert.ok(rows?.length);
  for (const row of rows) assert.match(row, /^[ -~]{1,60}$/);
  assert.match(rows.join(' '), /Client.*Worker.*D1/);
});

test('the exported files preserve labels, descriptions and order relationships', () => {
  const files = extract(doc.replaceAll('\n', '\r\n'));
  assert.deepEqual([...files.keys()], ['flowchart.mmd', 'sequenceDiagram.mmd', 'erDiagram.mmd']);
  const sources = [...doc.matchAll(/^```mermaid\n([\s\S]+?)^```/gm)];
  assert.deepEqual(
    [...files.values()],
    sources.map((match) => match[1]),
  );
  assert.match(files.get('flowchart.mmd'), /GET .*orders/);
  assert.match(files.get('sequenceDiagram.mmd'), /200[\s\S]+404/);
  assert.match(files.get('erDiagram.mmd'), /ORDER \|\|--\|\{ LINE_ITEM/);
  for (const body of files.values()) {
    assert.match(body, /accTitle: .{8}/);
    assert.match(body, /accDescr: .{30}/);
  }
});

test('reject incomplete sets and repeated diagram types', () => {
  for (const broken of [
    doc.replace('accDescr:', 'comment:'),
    doc.replace('accTitle:', 'comment:'),
    doc.replace('```mermaid', '```text'),
    doc.replace('\nerDiagram\n', '\nsequenceDiagram\n'),
  ])
    assert.throws(() => extract(broken), /Invalid diagram set/);
});
