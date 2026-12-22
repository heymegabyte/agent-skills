import { groupedRows } from './context-graph-references.ts';

export type ChangeSlice = { symbol: string; path: string };

export function assertGraphDefinitions(slices: readonly ChangeSlice[], search: unknown) {
  const definitions = groupedRows(search, 'search');
  if (!definitions || new Set(slices.map(slice => slice.symbol)).size !== slices.length
    || slices.some(({ symbol, path }) => {
      const rows = definitions.filter(row => row.qualified === symbol);
      return rows.length !== 1 || rows[0].file !== path || (rows[0].label !== 'Function' && rows[0].label !== 'Method');
    })) throw new Error('Codebase Memory could not verify the selected change definitions');
}

export function orderedGraphSlices(slices: readonly ChangeSlice[], search: unknown, traces: readonly unknown[]) {
  assertGraphDefinitions(slices, search);
  if (slices.length !== traces.length) throw new Error('Codebase Memory change dependencies are incomplete');
  const selected = new Set(slices.map(({ symbol }) => symbol));
  const dependencies = slices.map(({ symbol, path }, index) => {
    const trace = traces[index] as {
      function?: unknown; mode?: unknown; direction?: unknown;
    } | null;
    const rows = groupedRows(trace, 'callees');
    if (trace?.function !== symbol || trace.mode !== 'calls' || trace.direction !== 'outbound'
      || !rows || rows.some(row => row.hop !== 1)) {
      throw new Error('Codebase Memory change dependencies are incomplete');
    }
    const callees = rows.map(row => row.qualified);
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
