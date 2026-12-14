#!/usr/bin/env node
/**
 * Skills MCP Gateway — server entry point.
 *
 * Cuts skill context from ~50K tokens to ~1K by indexing every skill, rule,
 * agent, and command behind 3 meta-tools (the mcpzip pattern):
 *
 *   search_skills(query, kind?, max_results?)  — ranked full-text search
 *   load_skill(name, sections?, cursor?)                — one skill's full body on demand
 *   find_rule(topic, max_results?)             — authoritative rule text for a topic
 *
 * Design notes
 *  - The index is built from the plugin directory on startup and cached at
 *    `<root>/.skills-gateway-index.json`. The cache is reused when its digest
 *    still matches the files on disk; otherwise it is rebuilt and rewritten.
 *  - The index never enters the model's context. Only the 3 tool schemas plus
 *    the current call's result do.
 *  - Every failure returns `isError: true`. A search that finds nothing is a
 *    normal empty result with a suggestion, not an error — so clients retry
 *    with broader words instead of surfacing a crash.
 *  - `SKILLS_GATEWAY_ROOT` overrides the plugin root (useful for tests);
 *    `SKILLS_GATEWAY_NO_CACHE=1` disables the on-disk cache;
 *    `SKILLS_GATEWAY_WATCH=0` disables incremental re-indexing.
 *  - The index is live: a debounced file watcher folds changed markdown into it
 *    (see ./watcher.ts), so edits and `git pull` land without a restart.
 *
 * @module
 */
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildIndex,
  INDEX_FILENAME,
  INDEX_VERSION,
  markdownHeadings,
  stripFrontmatter,
  writeIndexCache,
  type IndexEntry,
  type IndexFile,
} from './index-builder.js';
import { formatHits, searchEntries } from './search.js';
import { findRuleForMeasure } from './format.js';
import { startIndexWatcher, type IndexWatcher } from './watcher.js';
import {
  FindRuleInputSchema,
  LoadSkillInputSchema,
  SearchSkillsInputSchema,
  TOOL_DEFINITIONS,
} from './tools.js';

// The input schemas live in ./tools.ts next to the tool manifest; the handlers
// below enforce them. Re-exported for embedders and the fleet validator.
export { SearchSkillsInputSchema, LoadSkillInputSchema, FindRuleInputSchema };
// Local CLI helpers. Only TOOL_DEFINITIONS are registered with the MCP server.
export { routeTask, formatMcpServerRoutes } from './router.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DEFAULT_ROOT = resolve(__dirname, '..', '..', '..', '..');
const ROOT = resolve(process.env.SKILLS_GATEWAY_ROOT ?? DEFAULT_ROOT);
/** Read at call time so tests and embedders can toggle it after import. */
const cacheDisabled = (): boolean => process.env.SKILLS_GATEWAY_NO_CACHE === '1';

/** Load the cached index when it is still valid, else rebuild and rewrite it. */
export function loadIndex(root: string): IndexFile {
  const cachePath = join(root, INDEX_FILENAME);
  const fresh = buildIndex(root);
  if (!cacheDisabled()) {
    try {
      if (existsSync(cachePath)) {
        const cached = JSON.parse(readFileSync(cachePath, 'utf-8')) as IndexFile;
        if (cached.version === INDEX_VERSION && cached.root === root && cached.digest === fresh.digest) return cached;
      }
    } catch {
      /* corrupt cache — fall through to rewrite */
    }
    writeIndexCache(root, fresh);
  }
  return fresh;
}

/**
 * A live index + name map. Rebuilds the map lazily whenever the digest of the
 * source changes, which is what makes a watcher-driven re-index invisible to
 * callers: `view.index` is always current at call time.
 */
export class GatewayView {
  private readonly source: () => IndexFile;
  private byName = new Map<string, IndexEntry[]>();
  private builtDigest = '';

  constructor(source: IndexFile | (() => IndexFile)) {
    this.source = typeof source === 'function' ? source : () => source;
    this.refresh();
  }

  /** Current index; refreshes the name map first if the digest moved. */
  get index(): IndexFile {
    return this.refresh();
  }

  /** Name/alias → entries for the current index. */
  get names(): Map<string, IndexEntry[]> {
    this.refresh();
    return this.byName;
  }

  private refresh(): IndexFile {
    const current = this.source();
    if (current.digest !== this.builtDigest) {
      const map = new Map<string, IndexEntry[]>();
      for (const entry of current.entries) {
        for (const key of [entry.path, entry.name, ...entry.aliases]) {
          const list = map.get(key) ?? [];
          list.push(entry);
          map.set(key, list);
        }
      }
      this.byName = map;
      this.builtDigest = current.digest;
    }
    return current;
  }
}

/** `createServer` serves whatever its index source holds at call time. */
export function createServer(index: IndexFile | (() => IndexFile)): Server {
  const view = new GatewayView(index);

  const server = new Server(
    { name: 'skills-gateway-mcp', version: '1.2.1' },
    { capabilities: { tools: {} } },
  );

  // Served from the one manifest that the token measurement also reads, so the
  // budget this server reports is exactly the budget a client pays.
  server.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: TOOL_DEFINITIONS.map((tool) => ({
      "name": tool.name,
      "description": tool.description,
      "inputSchema": tool.inputSchema,
    })),
  }));

  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;
    const liveIndex = view.index;
    const liveNames = view.names;

    switch (name) {
      case 'search_skills': {
        const parsed = SearchSkillsInputSchema.safeParse(args ?? {});
        if (!parsed.success) return toolError(`Invalid arguments for search_skills: ${parsed.error.message}`);
        const { query, kind, max_results } = parsed.data;
        const hits = searchEntries(liveIndex.entries, query, { kind, limit: max_results ?? 8 });
        if (hits.length === 0) {
          return toolText(
            `No matches for "${query}". The gateway indexes ${liveIndex.entries.length} entries (skills, rules, agents, commands). Try broader words, or call find_rule for a rule topic.`,
          );
        }
        return toolText(`${hits.length} result(s) for "${query}":\n\n${formatHits(hits, query)}`);
      }

      case 'load_skill': {
        const parsed = LoadSkillInputSchema.safeParse(args ?? {});
        if (!parsed.success) return toolError(`Invalid arguments for load_skill: ${parsed.error.message}`);
        const { name: requested, sections, cursor } = parsed.data;
        const candidates = liveNames.get(requested);
        if (!candidates || candidates.length === 0) {
          const near = searchEntries(liveIndex.entries, requested, { limit: 3 });
          const hint = near.length ? ` Did you mean: ${near.map((h) => h.entry.name).join(', ')}?` : '';
          return toolError(`No entry named "${requested}".${hint}`);
        }
        // A search result exposes its indexed path so duplicate names remain addressable.
        const entry = candidates.find(e => e.path === requested) ??
          candidates.find(e => e.name === requested && e.path.endsWith('/SKILL.md')) ??
          candidates.find(e => e.name === requested) ?? candidates[0];
        const filePath = join(liveIndex.root, entry.path);
        let content: string;
        try {
          content = readFileSync(filePath, 'utf-8');
        } catch (err) {
          return toolError(`Could not read ${entry.path}: ${String(err)}`);
        }
        content = stripFrontmatter(content);
        if (sections && sections.length > 0) {
          const parts: string[] = [];
          const missing: string[] = [];
          for (const wanted of sections) {
            const body = extractSection(content, wanted);
            if (body === null) missing.push(wanted);
            else parts.push(body);
          }
          if (parts.length === 0) {
            return toolError(
              `None of the requested sections exist in ${entry.name}. Available: ${entry.sections.slice(0, 20).join(', ') || 'none'}.`,
            );
          }
          content = parts.join('\n\n');
          if (missing.length) content += `\n\n_(sections not found: ${missing.join(', ')})_`;
        }
        return loadPage(`# ${entry.name} (${entry.kind})\npath: ${entry.path}\n\n${content}`, cursor);
      }

      case 'find_rule': {
        const parsed = FindRuleInputSchema.safeParse(args ?? {});
        if (!parsed.success) return toolError(`Invalid arguments for find_rule: ${parsed.error.message}`);
        const { topic, max_results } = parsed.data;
        const hits = searchEntries(liveIndex.entries, topic, { kind: 'rule', limit: max_results ?? 3 });
        if (hits.length === 0) {
          const elsewhere = searchEntries(liveIndex.entries, topic, { limit: 3 });
          const hint = elsewhere.length
            ? ` Closest entries overall: ${elsewhere.map((h) => `${h.entry.name} (${h.entry.kind})`).join(', ')}.`
            : '';
          return toolText(`No rule matches "${topic}". The topic may live in a skill or agent — use search_skills.${hint}`);
        }
        return toolText(findRuleForMeasure(liveIndex.root, liveIndex.entries, topic, max_results ?? 3));
      }

      default:
        return toolError(`Unknown tool: ${name}`);
    }
  });

  return server;
}

/** Extract a heading section (any level) by case-insensitive title. */
export function extractSection(markdown: string, title: string): string | null {
  const wanted = title.trim().toLowerCase();
  const lines = markdown.split('\n');
  const headings = markdownHeadings(lines);
  const matches: string[] = [];
  for (let i = 0; i < headings.length;) {
    const start = headings[i++];
    if (start.title.toLowerCase() !== wanted) continue;
    while (i < headings.length && headings[i].level > start.level) i++;
    matches.push(lines.slice(start.line, headings[i]?.line).join('\n').trimEnd());
  }
  return matches.length ? matches.join('\n\n') : null;
}

/** Keep short responses unchanged. Bind continuation positions to the exact rendered document. */
function loadPage(text: string, cursor?: string) {
  if (!cursor && text.length <= 60_000) return toolText(text);
  const digest = createHash('sha256').update(text).digest('hex');
  const token = (offset: number) =>
    offset + '.' + createHash('sha256').update(digest + ':' + offset).digest('hex').slice(0, 32);
  const start = cursor ? Number(cursor.split('.')[0]) : 0;
  if (cursor && (!Number.isSafeInteger(start) || start <= 0 || start >= text.length || token(start) !== cursor ||
      /[\uDC00-\uDFFF]/.test(text[start]))) {
    return toolError('Invalid or stale cursor. Restart load_skill without a cursor.');
  }
  if (text.length - start <= 60_000) return toolText(text.slice(start));
  let end = start + 59_900;
  if (/[\uD800-\uDBFF]/.test(text[end - 1])) end--;
  const nextCursor = token(end);
  return {
    ...toolText(text.slice(start, end) + '\n\n<!-- next_cursor=' + nextCursor + ' -->'),
    structuredContent: { nextCursor },
  };
}

/** Successful result. The audit's isError heuristic expects no isError on success. */
function toolText(text: string) {
  return { content: [{ type: 'text' as const, text: text.length > 60_000 ? text.slice(0, 59_999) + '…' : text }] };
}

function toolError(text: string) {
  return { content: [{ type: 'text' as const, text }], isError: true };
}

async function main(): Promise<void> {
  let index = loadIndex(ROOT);
  const report = (label: string, next: IndexFile): void => {
    const counts = next.entries.reduce<Record<string, number>>((acc, e) => {
      acc[e.kind] = (acc[e.kind] ?? 0) + 1;
      return acc;
    }, {});
    process.stderr.write(
      `[skills-gateway] ${label} root=${ROOT} entries=${next.entries.length} ` +
        `${Object.entries(counts).map(([k, v]) => `${k}=${v}`).join(' ')} digest=${next.digest}\n`,
    );
  };
  report('ready', index);

  let watcher: IndexWatcher | null = null;
  if (process.env.SKILLS_GATEWAY_WATCH !== '0') {
    watcher = startIndexWatcher({
      root: ROOT,
      index: () => index,
      onIndex: (next, info) => {
        index = next;
        if (!cacheDisabled()) writeIndexCache(ROOT, next);
        process.stderr.write(
          `[skills-gateway] reindex ${info.mode} changed=${info.changed.length} digest=${next.digest}\n`,
        );
      },
      onError: (error) => process.stderr.write(`[skills-gateway] watcher: ${String(error)}\n`),
    });
    const stop = (): void => watcher?.close();
    process.on('exit', stop);
    process.on('SIGINT', () => {
      stop();
      process.exit(0);
    });
    process.on('SIGTERM', () => {
      stop();
      process.exit(0);
    });
  }

  const server = createServer(() => index);
  await server.connect(new StdioServerTransport());
  server.onclose = () => watcher?.close();
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((err) => {
    process.stderr.write(`[skills-gateway] fatal: ${String(err)}\n`);
    process.exit(1);
  });
}
