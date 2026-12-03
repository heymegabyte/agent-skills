/** Attach literal source references to an already verified Codebase Memory node. */

import { constants, fstatSync, openSync, readSync, realpathSync, closeSync } from 'node:fs';
import { isAbsolute, posix, resolve, sep } from 'node:path';

const MAX_SOURCE_BYTES = 64 * 1024;

export function relativeGraphPath(path: unknown): path is string {
  return typeof path === 'string' && path.length > 0 && path.length <= 240
    && !isAbsolute(path) && !path.includes('\\') && !path.split('/').some((part) => !part || part === '.' || part === '..');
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

export function qualifiedGraphDefinition(data: unknown, target: string, symbol: string): string | undefined {
  const table = data as { cols?: unknown; groups?: unknown; truncated?: unknown; has_more?: unknown } | null;
  if (!table || !Array.isArray(table.cols) || !Array.isArray(table.groups)) return;
  const nameColumn = table.cols.indexOf('name');
  if (nameColumn < 0 || table.truncated === true || table.has_more === true) return;
  const names = table.groups.flatMap((group) => group?.file === target && typeof group.qn_prefix === 'string'
    && Array.isArray(group.rows) ? group.rows.filter((row: unknown) => Array.isArray(row) && row[nameColumn] === symbol)
      .map(() => group.qn_prefix ? `${group.qn_prefix}.${symbol}` : symbol) : []);
  if (names.length === 1) return names[0];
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
