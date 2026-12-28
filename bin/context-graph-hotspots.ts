/** Report graph incoming edges and independently measured source decision points. */

import { createRequire } from 'node:module';
import { isAbsolute, resolve } from 'node:path';

interface GraphTable {
  cols?: unknown;
  groups?: unknown;
  total?: unknown;
  returned?: unknown;
  has_more?: unknown;
  truncated?: unknown;
}

export function moduleHotspots(
  result: unknown,
  path: string,
  incomingThreshold: number,
  sourceDecisions: number | null,
  decisionThreshold: number,
) {
  const table = result as GraphTable | null;
  if (!table || !Array.isArray(table.cols) || !Array.isArray(table.groups)) {
    throw new Error('Codebase Memory did not return a bounded module table');
  }
  const columns = table.cols;
  const [name, label, incoming] = ['name', 'label', 'in'].map((column) => {
    const index = columns.indexOf(column);
    if (index < 0 || index !== columns.lastIndexOf(column)) {
      throw new Error('Codebase Memory returned missing or ambiguous module metrics');
    }
    return index;
  });
  const highFanIn: { symbol: string; incomingGraphEdges: number }[] = [];
  let valid = true;
  let count = 0;
  for (const group of table.groups) {
    if (group?.file !== path || !Array.isArray(group.rows)) {
      valid = false;
      continue;
    }
    for (const row of group.rows) {
      if (
        !Array.isArray(row) ||
        typeof row[name] !== 'string' ||
        !row[name].trim() ||
        typeof row[label] !== 'string' ||
        !row[label].trim() ||
        !Number.isSafeInteger(row[incoming]) ||
        row[incoming] < 0
      ) {
        valid = false;
        continue;
      }
      count += 1;
      if (['Function', 'Method'].includes(row[label]) && row[incoming] >= incomingThreshold) {
        highFanIn.push({ symbol: row[name], incomingGraphEdges: row[incoming] });
      }
    }
  }
  highFanIn.sort(
    (a, b) => b.incomingGraphEdges - a.incomingGraphEdges || a.symbol.localeCompare(b.symbol),
  );
  return {
    path,
    sourceDecisions,
    highDecisionCount: sourceDecisions === null ? null : sourceDecisions >= decisionThreshold,
    highFanIn,
    complete:
      valid &&
      count > 0 &&
      table.has_more === false &&
      table.truncated === false &&
      table.total === count &&
      (table.returned === undefined || table.returned === count),
  };
}

export function sourceDecisionCount(
  checkout: string,
  file: string,
  source: string,
  compiler?: string,
) {
  if (!/\.[cm]?[jt]sx?$/.test(file)) return null;
  // Resolve against the analyzed project, independent of this package's import map.
  const checkoutRequire = createRequire(resolve(checkout, 'package.json'));
  let resolved: string;
  try {
    resolved = checkoutRequire.resolve(compiler ?? 'typescript');
  } catch (error) {
    if (compiler !== undefined) throw error;
    return null;
  }
  if (!isAbsolute(resolved)) throw new Error('Expected an absolute TypeScript compiler path');
  const ts = checkoutRequire(resolved);
  const parsed = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
  if (parsed.parseDiagnostics?.length) return null;
  const decisionKinds = new Set([
    ts.SyntaxKind.IfStatement,
    ts.SyntaxKind.CaseClause,
    ts.SyntaxKind.ConditionalExpression,
    ts.SyntaxKind.ForStatement,
    ts.SyntaxKind.ForInStatement,
    ts.SyntaxKind.ForOfStatement,
    ts.SyntaxKind.WhileStatement,
    ts.SyntaxKind.DoStatement,
    ts.SyntaxKind.CatchClause,
  ]);
  const shortCircuitKinds = new Set([
    ts.SyntaxKind.AmpersandAmpersandToken,
    ts.SyntaxKind.BarBarToken,
    ts.SyntaxKind.QuestionQuestionToken,
  ]);
  let count = 0;
  function visit(node: { kind: number; operatorToken?: { kind: number } }) {
    if (
      decisionKinds.has(node.kind) ||
      (node.kind === ts.SyntaxKind.BinaryExpression &&
        shortCircuitKinds.has(node.operatorToken?.kind))
    )
      count += 1;
    ts.forEachChild(node, visit);
  }
  visit(parsed);
  return count;
}
