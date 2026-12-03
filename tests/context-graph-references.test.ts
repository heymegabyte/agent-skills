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
  const graph = { cols: ['label', 'name'], groups: [{ file: 'src/index.ts', qn_prefix: 'project.index', rows: [['Function', 'run']] }] };
  assert.equal(qualifiedGraphDefinition(graph, 'src/index.ts', 'run'), 'project.index.run');
  assert.equal(qualifiedGraphDefinition(graph, 'src/other.ts', 'run'), undefined);
  assert.equal(qualifiedGraphDefinition(graph, 'src/index.ts', 'runner'), undefined);
  assert.equal(qualifiedGraphDefinition({ ...graph, groups: [...graph.groups, ...graph.groups] }, 'src/index.ts', 'run'), undefined);
  assert.equal(qualifiedGraphDefinition({ ...graph, has_more: true }, 'src/index.ts', 'run'), undefined);
});
