import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { literalReferences, qualifiedGraphDefinition } from '../bin/context-graph-references.ts';

test('impact references require explicit scoped file evidence', (t) => {
  const temp = mkdtempSync(join(tmpdir(), 'graph-references-'));
  t.after(() => rmSync(temp, { recursive: true, force: true }));
  const root = realpathSync(temp);
  mkdirSync(join(root, 'docs'));
  writeFileSync(join(root, 'docs', 'adr.md'), 'src/index.ts.bak\nSelected [entry](../src/index.ts).\n');
  assert.deepEqual(literalReferences(root, 'src/index.ts', 'run', ['docs/adr.md']), [{
    kind: 'explicit_file_reference', path: 'docs/adr.md', line: 2, target: 'src/index.ts', graphName: 'run',
  }]);
  symlinkSync('adr.md', join(root, 'docs', 'link.md'));
  assert.throws(() => literalReferences(root, 'src/index.ts', 'run', ['docs/link.md']), /verified worktree/);
});

test('graph node confirmation needs the exact symbol and code path', () => {
  const graph = { total: 1, returned: 1, has_more: false, truncated: false, cols: ['label', 'name'], groups: [{ file: 'src/index.ts', qn_prefix: 'project.index', rows: [['Function', 'run']] }] };
  assert.equal(qualifiedGraphDefinition(graph, 'src/index.ts', 'run'), 'project.index.run');
  assert.equal(qualifiedGraphDefinition(graph, 'src/other.ts', 'run'), undefined);
  assert.equal(qualifiedGraphDefinition(graph, 'src/index.ts', 'runner'), undefined);
  assert.equal(qualifiedGraphDefinition({ ...graph, groups: [...graph.groups, ...graph.groups] }, 'src/index.ts', 'run'), undefined);
  assert.equal(qualifiedGraphDefinition({ ...graph, has_more: true }, 'src/index.ts', 'run'), undefined);
});

test('malformed search evidence cannot confirm a unique definition', () => {
  const group = { file: 'src.ts', qn_prefix: 'app', rows: [['run', 'Function']] };
  const graph = {
    cols: ['name', 'label'], groups: [group], total: 1, returned: 1, has_more: false, truncated: false,
  };
  const resolve = (patch: object) => qualifiedGraphDefinition({ ...graph, ...patch }, 'src.ts', 'run');
  assert.equal(resolve({}), 'app.run');
  for (const patch of [
    { cols: ['name', 'name'] }, { cols: ['name', 'label', 'label'] },
    { has_more: 'true' }, { truncated: 1 }, { has_more: undefined }, { truncated: undefined },
    { returned: 2 }, { total: 0 }, { count: 2 },
    { groups: [{ ...group, rows: [['run']] }] },
    { groups: [{ ...group, qn_prefix: '  ' }] },
    { groups: [{ ...group, rows: [['run', 'File']] }] },
    { groups: [group, { ...group, qn_prefix: undefined }], total: 2, returned: 2 },
    { groups: [group, { ...group, file: 'other.ts' }], total: 2, returned: 2 },
  ]) assert.equal(resolve(patch), undefined, JSON.stringify(patch));
  assert.equal(resolve({ groups: [{ ...group, qn_prefix: '' }] }), 'run');
  assert.equal(resolve({
    total: 2, returned: 2, groups: [group, { ...group, file: 'other.ts', qn_prefix: 'other' }],
  }), 'app.run');
});
