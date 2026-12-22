/** Resolve direct, test-labelled Codebase Memory callers to runner inputs. */

type Group = { qn_prefix?: unknown; file?: unknown; rows?: unknown };
type Grouped = { cols?: unknown; groups?: unknown };

export function groupedRows(value: unknown) {
  const table = value as Grouped | null;
  if (!table || !Array.isArray(table.cols) || !Array.isArray(table.groups)) return [];
  const cols = table.cols;
  return (table.groups as Group[]).flatMap((group) => {
    if (!group || typeof group.qn_prefix !== 'string' || !Array.isArray(group.rows)) return [];
    return group.rows.filter(Array.isArray).map((row) => ({
      name: row[cols.indexOf('name')],
      label: row[cols.indexOf('label')],
      hop: row[cols.indexOf('hop')],
      test: row[cols.indexOf('test')],
      qnPrefix: group.qn_prefix,
      file: group.file,
    }));
  });
}

const testLimit = 12;

export function directTestCallers(trace: unknown): string[] {
  const source = trace as {
    callers?: unknown; callers_total?: unknown; callers_total_relation?: unknown; truncated?: unknown;
  } | null;
  const rows = groupedRows(source?.callers);
  if (source?.truncated === true
    || (source?.callers_total !== undefined && source.callers_total !== rows.length)
    || (source?.callers_total_relation !== undefined && source.callers_total_relation !== 'eq')) return [];
  const names = rows
    .filter(({ name, hop, test }) => typeof name === 'string' && hop === 1 && test === true)
    .map(({ qnPrefix, name }) => qnPrefix ? `${qnPrefix}.${name}` : name);
  const unique = [...new Set(names)];
  return unique.length <= testLimit ? unique : [];
}

export function testFilesFromGraph(search: unknown, callers: readonly string[]): string[] {
  const result = search as { has_more?: unknown; truncated?: unknown } | null;
  if (result?.has_more === true || result?.truncated === true) return [];
  const requested = new Set(callers);
  const resolved = new Set<string>();
  const files = new Set<string>();
  for (const { name, qnPrefix, file } of groupedRows(search)) {
    if (typeof name !== 'string' || typeof file !== 'string') continue;
    const caller = qnPrefix ? `${qnPrefix}.${name}` : name;
    if (!requested.has(caller) || !/(?:^|\/)[^/]+\.(?:test|spec)\.[cm]?[jt]s$/.test(file)) continue;
    files.add(file);
    resolved.add(caller);
  }
  return resolved.size === requested.size && files.size <= testLimit ? [...files].sort() : [];
}
