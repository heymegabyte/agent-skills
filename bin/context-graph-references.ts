/** Attach literal source references to an already verified Codebase Memory node. */

import { constants, fstatSync, openSync, readSync, realpathSync, closeSync } from 'node:fs';
import { isAbsolute, posix, resolve, sep } from 'node:path';

const MAX_SOURCE_BYTES = 64 * 1024;

export function relativeGraphPath(path: unknown): path is string {
  return typeof path === 'string' && path.length > 0 && path.length <= 240
    && !/^[A-Za-z]:/.test(path) && !path.includes('\0') && !isAbsolute(path) && !path.includes('\\') && !path.split('/').some((part) => !part || part === '.' || part === '..');
}

export function readScopedGraphSource(root: string, reference: string): string | undefined {
  if (!relativeGraphPath(reference)) return;
  const file = resolve(root, reference);
  const actual = realpathSync(file);
  if (actual !== file || !actual.startsWith(root + sep)) throw new Error('Impact reference is outside the verified worktree');
  const fd = openSync(actual, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const stats = fstatSync(fd);
    if (!stats.isFile() || stats.size > MAX_SOURCE_BYTES) throw new Error('Impact reference exceeds source read limits');
    const data = Buffer.alloc(MAX_SOURCE_BYTES + 1);
    let offset = 0;
    while (offset < data.length) {
      const count = readSync(fd, data, offset, data.length - offset, null);
      if (count === 0) break;
      offset += count;
    }
    if (offset > MAX_SOURCE_BYTES) throw new Error('Impact reference exceeds source read limits');
    return new TextDecoder('utf-8', { fatal: true }).decode(data.subarray(0, offset));
  } finally {
    closeSync(fd);
  }
}

export function literalReferences(root: string, target: string, graphName: string, references: readonly string[]) {
  const edges = [];
  for (const file of [...new Set(references)]) {
    const text = readScopedGraphSource(root, file);
    if (text === undefined) continue;
    const relative = posix.relative(posix.dirname(file), target);
    const matches = [...new Set([target, `./${target}`, relative, `./${relative}`])]
      .filter(Boolean).map((value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    const pattern = new RegExp(`(?:^|[^A-Za-z0-9_./-])(?:${matches.join('|')})(?=$|[^A-Za-z0-9_./-])`);
    const lines = text.split(/\r?\n/);
    const number = lines.findIndex((line) => pattern.test(line));
    if (number >= 0) edges.push({ kind: 'explicit_file_reference', path: file, line: number + 1, target, graphName });
  }
  return edges;
}

interface GraphRow {
  name: string;
  qualified: string;
  file?: string;
  label?: string;
  hop?: number;
  test?: boolean;
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function identifier(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && value.trim() === value && !/[\0\r\n]/.test(value);
}

// An empty table is evidence only when the entire response validates.
export function groupedRows(value: unknown, kind: 'search' | 'callers' | 'callees'): GraphRow[] | undefined {
  if (!record(value)) return;
  const search = kind === 'search';
  const table = search ? value : value[kind];
  if (!record(table) || !Array.isArray(table.cols) || !Array.isArray(table.groups)) return;
  if (search) {
    if (table.has_more !== false || table.truncated !== false) return;
  } else if ((value.truncated !== undefined && value.truncated !== false)
    || value[kind + '_total_relation'] !== 'eq') return;
  const cols: unknown[] = table.cols;
  const required = search ? ['name', 'label'] : kind === 'callers' ? ['name', 'hop', 'test'] : ['name', 'hop'];
  if (!cols.every(identifier) || new Set(cols).size !== cols.length || !required.every(key => cols.includes(key))) return;
  const rows: GraphRow[] = [];
  for (const group of table.groups) {
    if (!record(group) || !Array.isArray(group.rows) || !group.rows.length) return;
    const prefix = group.qn_prefix;
    if (prefix !== '' && !identifier(prefix)) return;
    for (const raw of group.rows) {
      if (!Array.isArray(raw) || raw.length !== cols.length) return;
      const cell = (key: string): unknown => raw[cols.indexOf(key)];
      const name = cell('name');
      if (!identifier(name)) return;
      const row: GraphRow = { name, qualified: prefix ? prefix + '.' + name : name };
      if (search) {
        const label = cell('label');
        if (!identifier(label) || !relativeGraphPath(group.file)) return;
        row.file = group.file;
        row.label = label;
      } else {
        const hop = cell('hop');
        if (typeof hop !== 'number' || !Number.isSafeInteger(hop) || hop < 1) return;
        row.hop = hop;
        if (cols.includes('test')) {
          const test = cell('test');
          if (typeof test !== 'boolean') return;
          row.test = test;
        }
      }
      rows.push(row);
    }
  }
  if (search) {
    if (table.total !== rows.length || table.returned !== rows.length
      || (table.count !== undefined && table.count !== rows.length)) return;
  } else if (value[kind + '_total'] !== rows.length) return;
  return rows;
}

export function qualifiedGraphDefinition(data: unknown, target: string, symbol: string): string | undefined {
  const rows = groupedRows(data, 'search');
  if (!rows) return;
  const matches = rows.filter(row => row.file === target && row.name === symbol);
  if (matches.length !== 1) return;
  const { qualified, label } = matches[0];
  if (label !== 'Function' && label !== 'Method') return;
  if (rows.filter(row => row.qualified === qualified).length === 1) return qualified;
}

export function contractReferences(root: string, literals: readonly string[], files: readonly string[]) {
  const patterns = [...new Set(literals)].map((literal) => {
    const escaped = literal.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const endpoint = literal.startsWith('/');
    const adjacent = endpoint ? 'A-Za-z0-9_./%:-' : 'A-Za-z0-9_';
    const boundary = endpoint ? '|:(?=\\s|$)' : '';
    return { literal, pattern: new RegExp(`(?:^|[^${adjacent}])${escaped}(?=$|[^${adjacent}]${boundary})`) };
  });
  return [...new Set(files)].map((path) => {
    const lines = readScopedGraphSource(root, path)?.split(/\r?\n/) ?? [];
    return { path, literals: patterns.map(({ literal, pattern }) => {
      const matches = lines.flatMap((line, index) => pattern.test(line) ? [index + 1] : []);
      return { literal, lines: matches.slice(0, 20), total: matches.length };
    }) };
  });
}
