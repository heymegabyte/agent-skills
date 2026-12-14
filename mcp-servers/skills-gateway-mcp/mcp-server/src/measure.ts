/**
 * Compare two hypothetical eager loads with sampled local gateway responses.
 * Counts UTF-8 bytes of compact tool definitions and first-page text, excluding
 * protocol framing, request arguments, duplicated structured data and history.
 * Usage: node dist/measure.js [--root=<plugin-root>] [--json] [--out=<file>]
 */
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { CallToolResultSchema } from '@modelcontextprotocol/sdk/types.js';
import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import {
  approxTokens,
  buildIndex,
  parseFrontmatter,
  serialiseIndex,
  type EntryKind,
  type IndexFile,
} from './index-builder.js';
import { createServer } from './index.js';

export function defaultRoot(): string {
  return resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
}

interface Cost {
  bytes: number;
  tokens: number;
}

interface Probe extends Cost {
  name: 'search_skills' | 'find_rule' | 'load_skill';
  input: Record<string, string | number>;
  status: 'hit' | 'miss';
  hasNextPage: boolean;
}

export interface MeasureReport {
  root: string;
  generatedAt: string;
  entries: { total: number; skills: number; rules: number; agents: number; commands: number };
  before: {
    metadata: Cost & { description: string };
    allMarkdown: Cost & { description: string };
    heaviest: Array<{ path: string; kind: EntryKind; tokens: number }>;
  };
  after: {
    toolDefinitions: Cost;
    indexHeldServerSide: Cost & { sentToModel: false };
    perCall: Record<Probe['name'], Probe>;
    probes: Probe[];
    typicalTurnTokens: number;
  };
  reduction: {
    typicalTurnVsMetadataPct: number | null;
    typicalTurnVsAllMarkdownPct: number | null;
    constantVsMetadataPct: number | null;
    tokensSavedPerSession: number | null;
  };
}

function cost(bytes: number): Cost {
  return { bytes, tokens: approxTokens(bytes) };
}

function baselines(index: IndexFile): MeasureReport['before'] {
  let metadata = 0;
  let all = 0;
  for (const entry of index.entries) {
    const file = readFileSync(join(index.root, entry.path));
    if (file.length !== entry.sizeBytes) throw new Error('Size changed during measurement: ' + entry.path);
    all += file.length;
    metadata += entry.kind === 'rule'
      ? file.length
      : Buffer.byteLength(JSON.stringify(parseFrontmatter(file.toString('utf8'))));
  }
  return {
    metadata: { ...cost(metadata), description: 'compact parsed metadata for non-rules plus complete rule files' },
    allMarkdown: { ...cost(all), description: 'all indexed Markdown in full' },
    heaviest: [...index.entries]
      .sort((a, b) => b.sizeBytes - a.sizeBytes)
      .slice(0, 8)
      .map(e => ({ path: e.path, kind: e.kind, tokens: approxTokens(e.sizeBytes) })),
  };
}

async function sample(client: Client, name: Probe['name'], input: Probe['input']): Promise<Probe> {
  const result = CallToolResultSchema.parse(await client.callTool({ name, arguments: input }));
  const [part] = result.content;
  if (result.content.length !== 1 || part?.type !== 'text') throw new Error('Unexpected payload from ' + name);
  const miss = name === 'search_skills' ? part.text.startsWith('No matches for "')
    : name === 'find_rule' ? part.text.startsWith('No rule matches "')
    : result.isError && part.text.startsWith('No entry named "');
  if (result.isError && !miss) throw new Error(name + ' probe failed: ' + part.text);
  return {
    name, input, status: miss ? 'miss' : 'hit',
    hasNextPage: typeof result.structuredContent?.nextCursor === 'string',
    ...cost(Buffer.byteLength(part.text)),
  };
}

async function benchmark(index: IndexFile): Promise<MeasureReport['after']> {
  const server = createServer(index);
  const client = new Client({ name: 'gateway-measure', version: '1.0' });
  const [local, remote] = InMemoryTransport.createLinkedPair();
  try {
    await server.connect(remote);
    await client.connect(local);
    const { tools, nextCursor } = await client.listTools();
    if (nextCursor) throw new Error('Expected one page of gateway tool definitions');
    const toolDefinitions = cost(Buffer.byteLength(JSON.stringify(tools)));
    const search = await sample(client, 'search_skills', { query: 'stripe payments', max_results: 5 });
    const deploy = await sample(client, 'search_skills', { query: 'deploy cloudflare workers', max_results: 5 });
    const rule = await sample(client, 'find_rule', { topic: 'feature flags', max_results: 3 });
    const skill = await sample(client, 'load_skill', { name: 'architecture-and-stack' });
    return {
      toolDefinitions,
      indexHeldServerSide: { ...cost(Buffer.byteLength(serialiseIndex(index))), sentToModel: false },
      perCall: { search_skills: search, find_rule: rule, load_skill: skill },
      probes: [search, deploy, rule, skill],
      typicalTurnTokens: toolDefinitions.tokens + search.tokens,
    };
  } finally {
    await Promise.all([client.close(), server.close()]);
  }
}

function percent(after: number, before: number): number | null {
  return before ? Math.round((1 - after / before) * 1000) / 10 : null;
}

export async function measure(root: string): Promise<MeasureReport> {
  const index = buildIndex(root);
  const kinds = { skill: 0, rule: 0, agent: 0, command: 0 };
  for (const entry of index.entries) kinds[entry.kind]++;
  const before = baselines(index);
  const after = await benchmark(index);
  const hit = after.perCall.search_skills.status === 'hit';
  const metadata = before.metadata.tokens;
  return {
    root, generatedAt: new Date().toISOString(),
    entries: {
      total: index.entries.length, skills: kinds.skill, rules: kinds.rule,
      agents: kinds.agent, commands: kinds.command,
    },
    before, after,
    reduction: {
      typicalTurnVsMetadataPct: hit ? percent(after.typicalTurnTokens, metadata) : null,
      typicalTurnVsAllMarkdownPct: hit ? percent(after.typicalTurnTokens, before.allMarkdown.tokens) : null,
      constantVsMetadataPct: percent(after.toolDefinitions.tokens, metadata),
      tokensSavedPerSession: hit && metadata ? metadata - after.typicalTurnTokens : null,
    },
  };
}

function render({ before, after, reduction, entries }: MeasureReport): string {
  const pct = (n: number | null) => n === null ? 'unavailable' : n + '%';
  return [
    'Gateway estimates for ' + entries.total + ' indexed documents (UTF-8 bytes / 4, rounded up)',
    'Metadata and complete rules: ' + before.metadata.tokens,
    'All indexed Markdown: ' + before.allMarkdown.tokens,
    'Compact tool definitions: ' + after.toolDefinitions.tokens,
    'Server-only index bytes: ' + after.indexHeldServerSide.bytes,
    ...after.probes.map(p => p.name + ' ' + JSON.stringify(p.input) + ' ' + p.status
      + (p.hasNextPage ? ' (first page)' : '') + ': ' + p.tokens),
    'Definitions plus first search: ' + after.typicalTurnTokens,
    'Reduction versus metadata: ' + pct(reduction.typicalTurnVsMetadataPct),
    'Reduction versus full load: ' + pct(reduction.typicalTurnVsAllMarkdownPct),
    'Estimated tokens saved versus metadata: ' + (reduction.tokensSavedPerSession ?? 'unavailable'),
  ].join('\n') + '\n';
}

async function main(): Promise<void> {
  const { values } = parseArgs({ options: {
    root: { type: 'string' }, json: { type: 'boolean' }, out: { type: 'string' },
  } });
  if (values.root?.trim() === '' || values.out?.trim() === '') throw new Error('Expected nonempty paths');
  const root = resolve(values.root ?? defaultRoot());
  if (!statSync(join(root, 'rules')).isDirectory()) throw new Error('Expected a rules directory in ' + root);
  const report = await measure(root);
  const json = JSON.stringify(report, null, 2) + '\n';
  if (values.out) writeFileSync(values.out, json);
  process.stdout.write(values.json ? json : render(report));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => {
    process.stderr.write('Measurement failed: ' + String(error) + '\n');
    process.exitCode = 1;
  });
}
