import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import test from 'node:test';
import { moduleHotspots, sourceDecisionCount } from '../bin/context-graph-hotspots.ts';

const file = 'src/app.ts';
const rows = [
  [5, 'Method', 'beta'],
  [5, 'Function', 'alpha'],
  [2, 'Function', 'small'],
];
const table = {
  cols: ['in', 'label', 'name'],
  groups: [{ file, rows }],
  total: 3,
  returned: 3,
  has_more: false,
  truncated: false,
};
const report = (changes = {}) => moduleHotspots({ ...table, ...changes }, file, 5, null, 3);

test('counts only valid incoming edges with deterministic ordering and independent source state', () => {
  assert.deepEqual(report(), {
    path: file,
    sourceDecisions: null,
    highDecisionCount: null,
    complete: true,
    highFanIn: [
      { symbol: 'alpha', incomingGraphEdges: 5 },
      { symbol: 'beta', incomingGraphEdges: 5 },
    ],
  });
});

test('rejects ambiguous metric columns', () => {
  for (const cols of [
    ['in', 'label'],
    [...table.cols, 'in'],
    [...table.cols, 'name'],
  ]) {
    assert.throws(() => report({ cols }), /metrics/);
  }
});

test('contradictory counts and out-of-scope rows prevent complete evidence', () => {
  for (const changes of [
    { returned: 2 },
    { total: 4 },
    { truncated: true },
    { has_more: true },
    { groups: [...table.groups, { file: 'other.ts', rows }] },
    { groups: [{ file, rows: [...rows, null] }] },
  ]) {
    assert.equal(report(changes).complete, false, JSON.stringify(changes));
    assert.deepEqual(report(changes).highFanIn, report().highFanIn);
  }
});

test('invalid metrics never become candidates or establish coverage', () => {
  for (const invalid of [
    [Number.MAX_SAFE_INTEGER + 1, 'Function', 'n'],
    [5, 'Function', '  '],
    [-1, 'Method', 'n'],
    ['5', 'Function', 'n'],
    [5, null, 'n'],
    [],
  ]) {
    const result = report({ groups: [{ file, rows: [invalid] }], total: 1, returned: 1 });
    assert.equal(result.complete, false, JSON.stringify(invalid));
    assert.deepEqual(result.highFanIn, []);
  }
});

test('checkout compiler selection and explicit overrides preserve unknown source states', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'hotspot-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const dir = join(root, 'node_modules', 'typescript');
  mkdirSync(dir, { recursive: true });
  const compiler = join(dir, 'index.js');
  writeFileSync(
    compiler,
    `module.exports = {
    ScriptTarget: { Latest: 1 }, SyntaxKind: { IfStatement: 1, BinaryExpression: 2, QuestionQuestionToken: 3 },
    createSourceFile: (_, text) => ({ kind: 0, parseDiagnostics: text === 'invalid' ? [1] : [],
      children: [{kind: 1}, {kind: 2, operatorToken: {kind: 3}}, {kind: 2, operatorToken: {kind: 4}}] }),
    forEachChild: (node, visit) => node.children?.forEach(visit)
  };`,
  );
  assert.equal(sourceDecisionCount(relative(process.cwd(), root), file, 'source'), 2);
  assert.equal(sourceDecisionCount(process.cwd(), file, 'source', compiler), 2);
  assert.equal(sourceDecisionCount(root, file, 'invalid'), null);
  assert.equal(sourceDecisionCount(root, 'src/app.py', '', compiler), null);
  assert.throws(() => sourceDecisionCount(root, file, '', join(root, 'missing.cjs')), {
    code: 'MODULE_NOT_FOUND',
  });
});
