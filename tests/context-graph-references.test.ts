import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { confirmedGraphDefinition, literalReferences } from '../bin/context-graph-references.ts';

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
  const graph = { cols: ['label', 'name'], groups: [{ file: 'src/index.ts', rows: [['Function', 'run']] }] };
  assert.equal(confirmedGraphDefinition(graph, 'src/index.ts', 'run'), true);
  assert.equal(confirmedGraphDefinition(graph, 'src/other.ts', 'run'), false);
  assert.equal(confirmedGraphDefinition(graph, 'src/index.ts', 'runner'), false);
});
