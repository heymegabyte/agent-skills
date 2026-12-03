/** Report graph incoming edges and independently measured source decision points. */

import { createRequire } from 'node:module';

interface GraphTable {
  cols?: unknown;
  groups?: unknown;
  total?: unknown;
  returned?: unknown;
  has_more?: unknown;
  truncated?: unknown;
}

export function moduleHotspots(result: unknown, path: string, incomingThreshold: number, sourceDecisions: number | null, decisionThreshold: number) {
  const table = result as GraphTable | null;
  if (!table || !Array.isArray(table.cols) || !Array.isArray(table.groups)) {
    throw new Error('Codebase Memory did not return a bounded module table');
  }
  const columns = table.cols;
  const [name, label, incoming] = ['name', 'label', 'in'].map((column) => columns.indexOf(column));
  if ([name, label, incoming].includes(-1)) throw new Error('Codebase Memory omitted the module metrics');
  const rows = table.groups.flatMap((group) => {
    if (group?.file !== path || !Array.isArray(group.rows)) return [];
    return group.rows.filter(Array.isArray);
  });
  const highFanIn = rows.flatMap((row) =>
    ['Function', 'Method'].includes(row[label]) && typeof row[name] === 'string'
    && Number.isInteger(row[incoming]) && row[incoming] >= incomingThreshold
      ? [{ symbol: row[name] as string, incomingGraphEdges: row[incoming] as number }]
      : [],
  ).sort((a, b) => b.incomingGraphEdges - a.incomingGraphEdges || a.symbol.localeCompare(b.symbol));
  return {
    path, sourceDecisions, highDecisionCount: sourceDecisions === null ? null : sourceDecisions >= decisionThreshold,
    highFanIn,
    complete: rows.length > 0 && table.has_more === false && table.truncated === false && table.total === rows.length,
  };
}

export function sourceDecisionCount(checkout: string, file: string, source: string, compiler?: string) {
  if (!/\.[cm]?[jt]sx?$/.test(file)) return null;
  const require = createRequire(`${checkout}/package.json`);
  let resolved: string;
  try {
    resolved = compiler ?? require.resolve('typescript');
  } catch {
    return null;
  }
  const ts = require(resolved);
  const parsed = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
  if (parsed.parseDiagnostics?.length) return null;
  const decisionKinds = new Set([
    ts.SyntaxKind.IfStatement, ts.SyntaxKind.CaseClause, ts.SyntaxKind.ConditionalExpression,
    ts.SyntaxKind.ForStatement, ts.SyntaxKind.ForInStatement, ts.SyntaxKind.ForOfStatement,
    ts.SyntaxKind.WhileStatement, ts.SyntaxKind.DoStatement, ts.SyntaxKind.CatchClause,
  ]);
  const shortCircuitKinds = new Set([
    ts.SyntaxKind.AmpersandAmpersandToken, ts.SyntaxKind.BarBarToken, ts.SyntaxKind.QuestionQuestionToken,
  ]);
  let count = 0;
  function visit(node: { kind: number; operatorToken?: { kind: number } }) {
    if (decisionKinds.has(node.kind)
      || (node.kind === ts.SyntaxKind.BinaryExpression && shortCircuitKinds.has(node.operatorToken?.kind))) count += 1;
    ts.forEachChild(node, visit);
  }
  visit(parsed);
  return count;
}
