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

export function directTestCallers(trace: unknown): string[] {
  const source = trace as { callers?: unknown } | null;
  const names = groupedRows(source?.callers)
    .filter(({ name, hop, test }) => typeof name === 'string' && hop === 1 && test === true)
    .map(({ qnPrefix, name }) => qnPrefix ? `${qnPrefix}.${name}` : name);
  return [...new Set(names)].slice(0, 12);
}

export function testFilesFromGraph(search: unknown, callers: readonly string[]): string[] {
  const files = groupedRows(search)
    .filter(({ name, qnPrefix, file }) => typeof name === 'string' && typeof file === 'string'
      && callers.includes(qnPrefix ? `${qnPrefix}.${name}` : name)
      && /(?:^|\/)[^/]+\.(?:test|spec)\.[cm]?[jt]s$/.test(file))
    .map(({ file }) => file as string);
  return [...new Set(files)].sort();
}
