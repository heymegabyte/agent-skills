import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';

function fixture(t, files) {
  const root = mkdtempSync(join(tmpdir(), 'graph # '));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'bin/lib'), { recursive: true });
  for (const name of ['audit-crosslink-graph.mjs', 'lib/crosslinks.mjs']) {
    const source = new URL('../bin/' + name, import.meta.url);
    copyFileSync(source, join(root, 'bin', name));
  }
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  return (...args) => {
    const result = spawnSync(process.execPath, [join(root, 'bin/audit-crosslink-graph.mjs'), '--ci', ...args],
      { encoding: 'utf8', cwd: tmpdir(), timeout: 20000, maxBuffer: 8 * 1024 * 1024 });
    assert.ifError(result.error);
    return result;
  };
}

function graph(run) {
  const result = run('--json');
  assert.equal(result.status, 0, result.stderr);
  return JSON.parse(result.stdout);
}

test('redistribute sink rank and preserve relative scores for multiple references', t => {
  const run = fixture(t, { 'rules/a.md': '[[b]] [[b]] [[c]]', 'rules/b.md': '', 'rules/c.md': '' });
  const data = graph(run);
  // For a -> {b,b,c}, a = 1 / (3 + d), b = a * (1 + 2d/3), c = a * (1 + d/3).
  const level = 1 / (3 + 0.85);
  const round = n => Number(n.toFixed(4));
  assert.deepEqual(data.hubs, [
    { slug: 'b', score: round(level * (1 + 2 * 0.85 / 3)), inbound: 2 },
    { slug: 'c', score: round(level * (1 + 0.85 / 3)), inbound: 1 },
    { slug: 'a', score: round(level), inbound: 0 },
  ]);
  assert.deepEqual(data.isolated, []);
});

test('exclude examples and distinguish nested rule identity from non-rule targets', t => {
  const run = fixture(t, {
    'rules/a.md': '  ~~~\n[[b]]\n~~~\n[[nested/b|alias]] [[commands/b]] [[unknown]]',
    'rules/b.md': '<!-- [[a]] -->', 'rules/nested/b.md': '', 'commands/b.md': '[[b]]',
  });
  const data = graph(run);
  assert.equal(data.hubs.length, 3);
  assert.equal(data.hubs.find(row => row.slug === 'nested/b').inbound, 1);
  assert.deepEqual(data.isolated, ['b']);
  assert.match(run().stdout, /Nodes: 4 \| Edges: 2 \| Rules scanned: 3/);
});

test('isolated nodes have uniform scores and stable tie order with a fifteen-row limit', t => {
  const files = Object.fromEntries(Array.from({ length: 20 }, (_, i) => ['rules/rule-' + i + '.md', '']));
  const data = graph(fixture(t, files));
  assert.equal(data.hubs.length, 15);
  assert.equal(data.isolated.length, 20);
  assert.deepEqual(data.hubs.map(row => row.slug), data.isolated.slice(0, 15));
  assert.ok(data.hubs.every(row => row.score === 0.05));
});

test('invalid flags and missing sources fail operationally', t => {
  assert.equal(fixture(t, { 'rules/a.md': '' })('--unknown').status, 2);
  assert.equal(fixture(t, { 'commands/a.md': '' })('--json').status, 2);
});

test('large isolated lists survive stdout piping', t => {
  const files = Object.fromEntries(Array.from({ length: 800 }, (_, i) => ['rules/' + 'a'.repeat(160) + i + '.md', '']));
  assert.equal(graph(fixture(t, files)).isolated.length, 800);
});
