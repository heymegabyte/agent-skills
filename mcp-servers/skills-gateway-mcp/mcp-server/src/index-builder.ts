/**
 * index-builder.ts — builds the skills-gateway index from the plugin directory.
 *
 * The gateway answers `search_skills` / `find_rule` / `load_skill` from a compact,
 * JSON-serialisable index. Entry sources:
 *
 *   1. Skill files  — numbered categories, named packages, and their nested docs.
 *   2. Rule files   — `rules/**.md`.
 *   3. Agent files  — `agents/**.md`.
 *   4. Commands     — `commands/**.md`.
 *
 * Every entry carries frontmatter (name, description, priority, paths, tags) plus
 * a body-free summary, so the index never embeds full skill prose. `load_skill`
 * reads the real file on demand.
 *
 * @module
 */

import { closeSync, existsSync, lstatSync, openSync, readFileSync, readdirSync, renameSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { join, relative, basename, dirname } from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { isMap, isScalar, isSeq, parseDocument } from 'yaml';

export type EntryKind = 'skill' | 'rule' | 'agent' | 'command';

export interface IndexEntry {
  /** Stable slug: frontmatter name, else file basename. */
  name: string;
  /** Every other name this entry answers to (dir slug, frontmatter name, basename). */
  aliases: string[];
  kind: EntryKind;
  /** Plugin-root-relative posix path. */
  path: string;
  description: string;
  /** First sentence(s) of the body, trimmed to SUMMARY_CAP chars. */
  summary: string;
  /** Searchable haystack: description + tags + headings, lowercased. */
  terms: string;
  priority: number | null;
  /** Headings a `load_skill({sections})` call can address. */
  sections: string[];
  sizeBytes: number;
  modifiedMs: number;
}

export interface IndexFile {
  version: typeof INDEX_VERSION;
  builtAt: string;
  root: string;
  entries: IndexEntry[];
  digest: string;
}

export const INDEX_VERSION = 2;
export const INDEX_FILENAME = '.skills-gateway-index.json';
const SUMMARY_CAP = 600;
const SKIP_DIRS = new Set(['node_modules', '__pycache__', '.git', 'dist', '.pytest_cache']);

/** Bytes → rough token count at the repo's standard 4-bytes-per-token ratio. */
export function approxTokens(bytes: number): number {
  return Math.ceil(bytes / 4);
}

// ── Frontmatter ─────────────────────────────────────────────────────────────

export interface Frontmatter {
  [key: string]: string | string[] | number | null;
}

// Cache only small, exact header strings. A new header never reuses the old
// projection, even after an edit that preserves both file size and mtime.
const projections = new Map<string, Frontmatter>();
const MAX_CACHED_HEADERS = 1024;
const MAX_CACHED_CHARS = 8192;

function projectHeader(fields: string): Frontmatter {
  const existing = projections.get(fields);
  if (existing) return existing;
  const doc = parseDocument(fields, { schema: 'failsafe', resolveKnownTags: false, prettyErrors: false });
  if (doc.errors.length || !isMap(doc.contents)) return {};

  // Read top-level scalar nodes directly. Nested metadata and aliases never
  // become searchable fields, and we don't expand an arbitrary object graph.
  const values: Array<[string, Frontmatter[string]]> = [];
  for (const { key, value } of doc.contents.items) {
    if (!isScalar(key) || typeof key.value !== 'string') continue;
    if (isScalar(value) && typeof value.value === 'string') {
      const text = value.value.trim().replace(/\s*\n\s*/g, ' ');
      const integer = value.type === 'PLAIN' && /^-?\d+$/.test(text) && Number.isSafeInteger(Number(text));
      values.push([key.value, integer ? Number(text) : text]);
    } else if (isSeq(value)) {
      const items = value.items.flatMap(item => isScalar(item) && typeof item.value === 'string' ? [item.value.trim()] : []);
      if (items.length === value.items.length) values.push([key.value, items.filter(Boolean)]);
    }
  }
  const result = Object.fromEntries(values);
  if (fields.length <= MAX_CACHED_CHARS) {
    if (projections.size >= MAX_CACHED_HEADERS) projections.delete(projections.keys().next().value!);
    projections.set(fields, result);
  }
  return result;
}

/** Keep the public result mutable without exposing cached arrays to callers. */
export function parseFrontmatter(text: string): Frontmatter {
  const header = metadata(text);
  return header ? structuredClone(projectHeader(header.fields)) : {};
}

function metadata(text: string) {
  const open = /^\uFEFF?---[ \t]*\r?\n/.exec(text);
  if (!open) return null;
  const delimiter = /^---[ \t]*(?:\r?\n|$)/gm;
  delimiter.lastIndex = open[0].length;
  const close = delimiter.exec(text);
  if (!close) return null;
  const fields = text.slice(open[0].length, close.index);
  const first = fields.split(/\r?\n/).find(line => line.trim() && !line.trimStart().startsWith('#'));
  if (!first || !/^[A-Za-z_][\w-]*:(?:\s|$)/.test(first)) return null;
  return { fields, offset: delimiter.lastIndex };
}

export function stripFrontmatter(text: string): string {
  return text.slice(metadata(text)?.offset ?? 0);
}

/** Common fence boundaries for section selection and summary text. */
function scanMarkdown(lines: string[]) {
  const headings: Array<{ line: number; level: number; title: string }> = [];
  const prose: string[] = [];
  let fence = '';
  for (const [line, raw] of lines.entries()) {
    if (fence) {
      const close = raw.match(/^ {0,3}(`{3,}|~{3,})[ \t]*\r?$/);
      if (close?.[1].startsWith(fence)) fence = '';
      continue;
    }
    const opener = raw.match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
    if (opener && (opener[1][0] === '~' || !opener[2].includes('`'))) {
      fence = opener[1];
      continue;
    }
    const match = raw.replace(/\r$/, '').match(/^ {0,3}(#{1,6})(?=[ \t]|$)(.*)$/);
    if (match) {
      const title = match[2].replace(/[ \t]+#+[ \t]*$/, '').trim();
      headings.push({ line, level: match[1].length, title });
    } else {
      const text = raw.trim();
      if (text && !/^(?:#|\||---|>)/.test(text)) prose.push(text);
    }
  }
  return { headings, prose };
}

export function markdownHeadings(lines: string[]) {
  return scanMarkdown(lines).headings;
}

function firstParagraph(prose: string[], cap = SUMMARY_CAP): string {
  const sentences: string[] = [];
  for (const line of prose) {
    sentences.push(line);
    if (sentences.join(' ').length >= cap || /\.$/.test(line)) break;
  }
  return sentences.join(' ').slice(0, cap).replace(/[\uD800-\uDBFF]$/, '').trim();
}

// ── Walk ────────────────────────────────────────────────────────────────────

function isIndexable(file: string): boolean {
  return file.endsWith('.md');
}

function walk(dir: string, root: string, accept: (rel: string) => boolean, out: string[]): void {
  let names: string[];
  try {
    names = readdirSync(dir);
  } catch {
    return;
  }
  for (const name of names.sort()) {
    if (name.startsWith('.')) continue;
    if (SKIP_DIRS.has(name)) continue;
    const full = join(dir, name);
    let st;
    try {
      st = lstatSync(full);
    } catch {
      continue;
    }
    if (st.isDirectory()) {
      walk(full, root, accept, out);
    } else if (st.isFile() && isIndexable(name)) {
      if (accept(relative(root, full))) out.push(full);
    }
  }
}

/** Only real package directories participate. Mirrored symlinks point at canonical trees. */
function skillDirectory(path: string): boolean {
  return !!lstatSync(path, { throwIfNoEntry: false })?.isDirectory() &&
    !!lstatSync(join(path, 'SKILL.md'), { throwIfNoEntry: false })?.isFile();
}

function buildEntry(file: string, root: string, kind: EntryKind): IndexEntry | null {
  let text: string;
  let st;
  try {
    text = readFileSync(file, 'utf-8');
    st = statSync(file);
  } catch {
    return null;
  }
  const header = metadata(text);
  const fm = header ? projectHeader(header.fields) : {};
  const relPath = relative(root, file).split('\\').join('/');
  const { headings, prose } = scanMarkdown(text.slice(header?.offset ?? 0).split(/\r?\n/));
  const fmName = typeof fm.name === 'string' && fm.name ? fm.name : '';
  const name = fmName || basename(file).replace(/\.md$/, '');
  const description = typeof fm.description === 'string' && fm.description ? fm.description : firstParagraph(prose, 300);
  const tags = Array.isArray(fm.tags) ? (fm.tags as string[]) : [];
  const priority = typeof fm.priority === 'number' ? fm.priority : null;
  const heads = headings.map(h => h.title).filter(Boolean);

  const slug = basename(file) === 'SKILL.md' ? basename(dirname(file)) : basename(file, '.md');
  const aliases = slug === name ? [] : [slug];

  const terms = [
    name,
    description,
    ...tags,
    ...heads,
    typeof fm['when-to-use'] === 'string' ? fm['when-to-use'] : '',
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  return {
    name,
    aliases,
    kind,
    path: relPath,
    description,
    summary: firstParagraph(prose),
    terms,
    priority,
    sections: heads,
    sizeBytes: st.size,
    modifiedMs: Math.round(st.mtimeMs),
  };
}

/** Build the full index for a plugin root. Never embeds file bodies. */
export function buildIndex(root: string): IndexFile {
  return buildIndexDetailed(root).index;
}

export interface BuildResult {
  index: IndexFile;
  /** File path → entry kind for every indexed file. */
  files: Map<string, EntryKind>;
}

/** Build the index and report which files it covers. */
export function buildIndexDetailed(root: string): BuildResult {
  const files: Array<[string, EntryKind]> = [];

  const packageRoot = join(root, 'skills');
  const fixed = new Map<string, EntryKind>([['agents', 'agent'], ['commands', 'command'], ['rules', 'rule']]);
  const collect = (dir: string, kind: EntryKind) => {
    const found: string[] = [];
    walk(dir, root, () => true, found);
    for (const f of found) files.push([f, kind]);
  };
  for (const dir of readdirSync(root, { withFileTypes: true })) {
    if (!dir.isDirectory() || dir.name.startsWith('.') || SKIP_DIRS.has(dir.name)) continue;
    const full = join(root, dir.name);
    const kind = fixed.get(dir.name);
    if (kind) collect(full, kind);
    else if (dir.name === 'skills') {
      for (const pkg of readdirSync(packageRoot).sort()) {
        if (!pkg.startsWith('.') && !SKIP_DIRS.has(pkg) && skillDirectory(join(packageRoot, pkg))) {
          collect(join(packageRoot, pkg), 'skill');
        }
      }
    } else if (/^\d\d-/.test(dir.name) || skillDirectory(full)) collect(full, 'skill');
  }

  const entries: IndexEntry[] = [];
  for (const [file, kind] of files) {
    const e = buildEntry(file, root, kind);
    if (!e) continue;
    // A vendored skills/<slug> tree can coexist with the matching public package.
    const nested = e.path.match(/^.+\/skills\/([^/]+)\//);
    if (kind === 'skill' && nested && skillDirectory(join(packageRoot, nested[1]))) continue;
    entries.push(e);
  }

  entries.sort(compareEntries);

  const index: IndexFile = {
    version: INDEX_VERSION,
    builtAt: new Date().toISOString(),
    root,
    entries,
    digest: digestFor(entries),
  };
  const covered = new Map<string, EntryKind>();
  for (const entry of entries) covered.set(entry.path, entry.kind);
  return { index, files: covered };
}

/** Serialise the index exactly as it is written to disk. */
export function serialiseIndex(index: IndexFile): string {
  return JSON.stringify(index, null, 0);
}

/** Write the index cache, ignoring read-only mounts. Returns success. */
export function writeIndexCache(root: string, index: IndexFile): boolean {
  const temp = join(root, INDEX_FILENAME + '.' + randomUUID() + '.tmp');
  let created = false;
  try {
    const fd = openSync(temp, 'wx', 0o600);
    created = true;
    try {
      writeFileSync(fd, serialiseIndex(index));
    } finally {
      closeSync(fd);
    }
    renameSync(temp, join(root, INDEX_FILENAME));
    return true;
  } catch {
    if (created) {
      try { unlinkSync(temp); } catch { /* Cache is optional. */ }
    }
    return false;
  }
}

/** Token cost of the serialised index (~4 bytes/token). */
export function indexTokenCost(index: IndexFile): number {
  return approxTokens(Buffer.byteLength(serialiseIndex(index), 'utf-8'));
}

// ── Incremental re-index (file watcher) ─────────────────────────────────────

/** Canonical entry ordering — one definition so incremental and full agree. */
export function compareEntries(a: IndexEntry, b: IndexEntry): number {
  return a.kind === b.kind ? a.name.localeCompare(b.name) || a.path.localeCompare(b.path) : a.kind.localeCompare(b.kind);
}

/** Digest over indexed fields, including path, size and mtime; identical inputs give identical digests. */
export function digestFor(entries: IndexEntry[]): string {
  return createHash('sha256')
    .update(JSON.stringify(entries))
    .digest('hex')
    .slice(0, 16);
}

/**
 * Which index kind a plugin-root-relative path belongs to, or `null` when the
 * path is outside every indexed area (a caller must then fall back to a full
 * rebuild — e.g. a brand-new `NN-<slug>/` tree).
 */
export function kindForPath(relPath: string): EntryKind | null {
  const segments = relPath.split('\\').join('/').split('/');
  if (segments.length < 2) return null;
  const first = segments[0];
  if (/^\d\d-/.test(first)) return 'skill';
  if (first === 'rules') return 'rule';
  if (first === 'agents') return 'agent';
  if (first === 'commands') return 'command';
  return null;
}

export interface ReindexResult {
  index: IndexFile;
  /** `noop` when nothing indexable changed, `incremental` for a partial update. */
  mode: 'noop' | 'incremental' | 'full';
  /** Number of entries added, replaced, or removed. */
  touched: number;
}

/**
 * Fold a set of changed plugin-root-relative paths into an existing index.
 *
 * A `.md` path inside an indexed area rebuilds exactly one entry; a deleted
 * file drops its entry. Anything structural (a new directory, a non-markdown
 * path) triggers a full rebuild, because a watcher event cannot tell us which
 * files a directory rename added.
 */
export function reindexPaths(
  root: string,
  previous: IndexFile,
  changed: Iterable<string>,
): ReindexResult {
  const paths = [...new Set([...changed].map((p) => p.split('\\').join('/')))].filter(Boolean);
  if (paths.length === 0) return { index: previous, mode: 'noop', touched: 0 };

  const byPath = new Map(previous.entries.map((entry) => [entry.path, entry]));
  let touched = 0;
  /** Directories reached by a .md event; swept for entries whose file vanished. */
  const eventDirs = new Set<string>();

  for (const rel of paths) {
    const prior = byPath.get(rel);
    const kind = prior?.kind ?? kindForPath(rel);
    // Structural change (directory create/rename/delete) — only a full walk is correct.
    if (kind === null || !rel.endsWith('.md') || rel.endsWith('/SKILL.md') ||
        (kind === 'skill' && rel.includes('/skills/')) ||
        rel.split('/').some(part => !part || part.startsWith('.') || SKIP_DIRS.has(part))) {
      return { index: buildIndex(root), mode: 'full', touched: paths.length };
    }
    eventDirs.add(dirname(rel));
    const abs = join(root, ...rel.split('/'));
    let isFile = false;
    try {
      isFile = lstatSync(abs).isFile();
    } catch {
      isFile = false;
    }
    if (!isFile) {
      if (byPath.delete(rel)) touched++;
      continue;
    }
    const entry = buildEntry(abs, root, kind);
    if (!entry) {
      if (byPath.delete(rel)) touched++;
      continue;
    }
    if (prior && JSON.stringify(prior) === JSON.stringify(entry)) continue;
    byPath.set(rel, entry);
    touched++;
  }

  // A rename is reported at the *new* path only, so the old entry would keep
  // answering searches for a file that no longer exists. Sweep just the
  // directories this event set touched (a few stats), never the whole corpus.
  for (const [rel] of byPath) {
    if (!eventDirs.has(dirname(rel))) continue;
    if (existsSync(join(root, ...rel.split('/')))) continue;
    byPath.delete(rel);
    touched++;
  }

  if (touched === 0) return { index: previous, mode: 'noop', touched: 0 };
  const entries = [...byPath.values()].sort(compareEntries);
  return {
    index: {
      version: INDEX_VERSION,
      builtAt: new Date().toISOString(),
      root,
      entries,
      digest: digestFor(entries),
    },
    mode: 'incremental',
    touched,
  };
}
