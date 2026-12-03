import { groupedRows } from './context-graph-test-candidates.ts';

export type ChangeSlice = { symbol: string; path: string };

function qualifiedName(row: ReturnType<typeof groupedRows>[number]) {
  return row.qnPrefix ? `${row.qnPrefix}.${row.name}` : row.name;
}

export function orderedGraphSlices(slices: readonly ChangeSlice[], search: unknown, traces: readonly unknown[]) {
  const definitions = groupedRows(search);
  const matches = search as { has_more?: unknown; truncated?: unknown } | null;
  if (matches?.has_more !== false || matches.truncated !== false || slices.length !== traces.length
    || slices.some(({ symbol, path }) => {
      const rows = definitions.filter((row) => qualifiedName(row) === symbol);
      return rows.length !== 1 || rows[0].file !== path || !['Function', 'Method'].includes(rows[0].label);
    })) throw new Error('Codebase Memory could not verify the selected change definitions');

  const selected = new Set(slices.map(({ symbol }) => symbol));
  const dependencies = slices.map(({ symbol, path }, index) => {
    const trace = traces[index] as {
      function?: unknown; mode?: unknown; direction?: unknown; callees?: unknown;
      callees_total?: unknown; callees_total_relation?: unknown; truncated?: unknown;
    } | null;
    const rows = groupedRows(trace?.callees);
    if (trace?.function !== symbol || trace.mode !== 'calls' || trace.direction !== 'outbound'
      || trace.callees_total_relation !== 'eq' || trace.callees_total !== rows.length || trace.truncated === true
      || rows.some(({ name, hop }) => typeof name !== 'string' || hop !== 1)) {
      throw new Error('Codebase Memory change dependencies are incomplete');
    }
    const callees = rows.map(qualifiedName);
    return {
      symbol, path,
      dependsOn: [...new Set(callees.filter((callee) => callee !== symbol && selected.has(callee)))].sort(),
      outsideSelection: [...new Set(callees.filter((callee) => !selected.has(callee)))].sort(),
    };
  });

  const remaining = new Map(dependencies.map((item) => [item.symbol, item]));
  const order: string[] = [];
  while (remaining.size) {
    const next = [...remaining.keys()].sort().find((symbol) =>
      remaining.get(symbol)!.dependsOn.every((dependency) => !remaining.has(dependency)));
    if (!next) break;
    order.push(next);
    remaining.delete(next);
  }
  return {
    dependencies,
    order: remaining.size ? null : order,
    cycleAffected: [...remaining.keys()].sort(),
    scope: 'Advisory order for selected definitions and indexed direct calls. Verify external callers and other dependencies before dispatch.',
  };
}
