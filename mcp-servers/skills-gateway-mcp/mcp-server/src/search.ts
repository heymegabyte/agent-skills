/**
 * search.ts — ranked retrieval over the gateway index.
 *
 * Ranking is deliberately dependency-free and explainable: every token from the
 * query is scored against discrete fields with fixed weights, exact names
 * receive a large bonus, and a priority tiebreak favours always-load rules.
 *
 * @module
 */
import type { IndexEntry, EntryKind } from './index-builder.js';

export interface RankedHit {
  entry: IndexEntry;
  score: number;
  /** Which field produced the strongest single match. */
  matchField: 'name' | 'path' | 'description' | 'terms';
  /** Matched query tokens, in query order. */
  matchedTokens: string[];
}

export const STOPWORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'do', 'for', 'from', 'how', 'i',
  'if', 'in', 'is', 'it', 'me', 'my', 'of', 'on', 'or', 'so', 'that', 'the', 'to',
  'use', 'was', 'what', 'when', 'where', 'which', 'who', 'why', 'with', 'you',
]);

const WEIGHT = {
  name: 60,
  path: 20,
  description: 10,
  terms: 4,
} as const;

const EXACT_NAME_BONUS = 250;
const PRIORITY_1_BONUS = 6;
const SKILL_BONUS = 3;

function normalize(text: string): string {
  return text.toLowerCase().normalize('NFC');
}

/** Keep distinct multilingual query words in first-use order. */
export function tokenize(query: string): string[] {
  const words = normalize(query)
    .replace(/[^\p{L}\p{M}\p{N}+\s-]/gu, ' ')
    .split(/\s+/)
    .map(t => t.replace(/^-+|-+$/g, ''))
    .filter(t => /[\p{L}\p{N}]/u.test(t) && !STOPWORDS.has(t) && !/^[a-z0-9]$/.test(t));
  return [...new Set(words)];
}

// An expansion is an alternative for one query word, never extra votes.
const ACRONYMS = new Map<string, readonly string[]>([
  ['i18n', ['internationalization', 'multilingual', 'localization']],
  ['a11y', ['accessibility']],
  ['cwv', ['core web vitals', 'performance']],
  ['rls', ['row level security']],
  ['pseo', ['programmatic seo']],
  ['geo', ['generative engine optimization', 'ai search']],
  ['llm', ['large language model']],
  ['mcp', ['model context protocol']],
  ['og', ['open graph']],
]);

function scoreEntry(entry: IndexEntry, tokens: string[]): { score: number; field: RankedHit['matchField']; matched: string[] } {
  const name = normalize(entry.name);
  const names = [name, ...entry.aliases.map(normalize)];
  const path = normalize(entry.path);
  const description = normalize(entry.description);
  let terms = normalize(entry.terms);
  // Only expand explicit acronym words in the document, once per short form.
  const words = new Set(terms.split(/[^\p{L}\p{M}\p{N}]+/u));
  for (const [short, expansions] of ACRONYMS) {
    if (words.has(short)) terms += ' ' + expansions.join(' ');
  }

  let score = 0;
  let field: RankedHit['matchField'] = 'terms';
  const matched: string[] = [];
  for (const token of tokens) {
    const before = score;
    const aliases = ACRONYMS.get(token);
    const matches = (text: string) => text.includes(token) || aliases?.some(alias => text.includes(alias));
    if (names.some(matches)) {
      score += WEIGHT.name;
      field = 'name';
    }
    if (matches(path)) {
      score += WEIGHT.path;
      if (field !== 'name') field = 'path';
    }
    if (matches(description)) {
      score += WEIGHT.description;
      if (field === 'terms') field = 'description';
    }
    if (matches(terms)) score += WEIGHT.terms;
    if (score > before) matched.push(token);
  }

  if (matched.length === 0) return { score: 0, field, matched };

  // Require at least half the query tokens (min 1) to match, so a single
  // incidental word does not surface an unrelated skill.
  const need = Math.max(1, Math.ceil(tokens.length / 2));
  if (matched.length < need) return { score: 0, field, matched };

  // A name or alias token ("05-architecture-and-stack") is a stronger identity
  // signal than a word inside a description; an exact name hit wins outright.
  // Only the entry's own name contributes a slug bonus. Directory aliases are
  // shared by every file in the folder, so they must not lift a sibling above
  // the canonical skill the caller asked for.
  // A name token wins for weak queries ("stripe") but must not drown out a
  // multi-token query whose words are spread across description and tags.
  const nameTokenBonus = tokens.length === 1 ? EXACT_NAME_BONUS : EXACT_NAME_BONUS / 5;
  if (tokens.some((t) => t.length > 4 && name.includes(t))) score += nameTokenBonus;
  const normalised = tokens.join(' ');
  // Asking for a whole skill folder ("05-architecture-and-stack") ranks its
  // SKILL.md above the reference docs beside it.
  if (normalised === path.split('/')[0]) {
    score += /\/SKILL\.md$/.test(entry.path) ? EXACT_NAME_BONUS * 3 : EXACT_NAME_BONUS / 2;
  }
  // `entry.name` is the public handle; aliases are lookups. A direct handle
  // hit must beat an alias hit on a sibling file.
  const exact = name === normalised;
  const strippedExact = name.replace(/^\d+-/, '') === normalised;
  const aliasExact = !exact && names.some((n) => n === normalised);
  // Directory aliases are shared by every file in that directory, so an alias
  // hit alone is weaker than a hit on the file's own name.
  if (exact) score += EXACT_NAME_BONUS * 8;
  else if (strippedExact) score += EXACT_NAME_BONUS * 4;
  else if (aliasExact) score += EXACT_NAME_BONUS * 2;
  if (entry.priority === 1) score += PRIORITY_1_BONUS;
  if (entry.kind === 'skill') {
    // The canonical SKILL.md of a directory outranks the reference docs beside it
    // when the directory slug is what the caller asked for.
    score += /\/SKILL\.md$/.test(entry.path) ? SKILL_BONUS * 3 : SKILL_BONUS;
  }

  return { score, field, matched };
}

/**
 * Rank entries for a query.
 *
 * @param entries  The full index.
 * @param query    Natural-language query.
 * @param opts.kind    Restrict to one entry kind.
 * @param opts.limit   Max hits (default 10).
 */
export function searchEntries(
  entries: readonly IndexEntry[],
  query: string,
  opts: { kind?: EntryKind; limit?: number } = {},
): RankedHit[] {
  // Preserve exact public handles even when they contain stopwords or punctuation.
  const raw = normalize(query.trim());
  if (!raw) return [];
  const direct = entries.some((e) => (!opts.kind || e.kind === opts.kind) && normalize(e.name) === raw);
  const tokens = direct ? [raw] : tokenize(raw);
  if (tokens.length === 0) return [];
  const limit = Math.min(Math.max(opts.limit ?? 10, 1), 25);

  const hits: RankedHit[] = [];
  for (const entry of entries) {
    if (opts.kind && entry.kind !== opts.kind) continue;
    const { score, field, matched } = scoreEntry(entry, tokens);
    if (score > 0) hits.push({ entry, score, matchField: field, matchedTokens: matched });
  }

  hits.sort(
    (a, b) =>
      b.score - a.score ||
      a.entry.name.localeCompare(b.entry.name) ||
      a.entry.path.localeCompare(b.entry.path),
  );
  return hits.slice(0, limit);
}

/** Render one hit as a compact, token-cheap result block. */
export function formatHit(hit: RankedHit): string {
  const { entry } = hit;
  const meta = [entry.kind, `score ${Math.round(hit.score)}`];
  if (entry.priority !== null) meta.push(`priority ${entry.priority}`);
  return [
    `### ${entry.name} — ${meta.join(' · ')}`,
    `path: ${entry.path}`,
    `desc: ${truncate(entry.description, 220)}`,
    `loaded by: load_skill({ name: ${JSON.stringify(entry.path)} })`,
  ].join('\n');
}

/** Render a ranked result list. Omits the header when empty is caller-handled. */
export function formatHits(hits: readonly RankedHit[], query: string): string {
  return hits.map(formatHit).join('\n\n');
}

/** Bound a UTF-16 preview without splitting a supplementary character. */
export function safePrefix(text: string, max: number): string {
  if (max <= 0) return '';
  if (text.length <= max) return text;
  const last = text.charCodeAt(max - 1);
  return text.slice(0, last >= 0xd800 && last <= 0xdbff ? max - 1 : max);
}

export function truncate(s: string, max: number): string {
  if (max <= 0) return '';
  const clean = s.replace(/\s+/g, ' ').trim();
  return clean.length <= max ? clean : `${safePrefix(clean, max - 1).trimEnd()}…`;
}
