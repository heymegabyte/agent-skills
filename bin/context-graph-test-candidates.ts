/** Resolve direct, test-labelled Codebase Memory callers to runner inputs. */

import { groupedRows } from './context-graph-references.ts';

const testLimit = 12;

export function directTestCallers(trace: unknown): string[] {
  const rows = groupedRows(trace, 'callers');
  if (!rows) return [];
  const names = rows.filter(row => row.hop === 1 && row.test).map(row => row.qualified);
  const unique = [...new Set(names)];
  return unique.length <= testLimit ? unique : [];
}

export function testFilesFromGraph(search: unknown, callers: readonly string[]): string[] {
  const rows = groupedRows(search, 'search');
  const requested = new Set(callers);
  if (!rows || requested.size > testLimit) return [];
  const files = new Set<string>();
  for (const caller of requested) {
    const matches = rows.filter(row => row.qualified === caller);
    if (matches.length !== 1) return [];
    const { file, label } = matches[0];
    if (!file || (label !== 'Function' && label !== 'Method')
      || !/(?:^|\/)[^/]+\.(?:test|spec)\.[cm]?[jt]s$/.test(file)) return [];
    files.add(file);
  }
  return [...files].sort();
}
