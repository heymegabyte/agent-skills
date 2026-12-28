#!/usr/bin/env -S node --experimental-strip-types
/**
 * paperclip-mcp — Universal Emdash + Paperclip On-Demand Skill, Rule & MCP Router CLI.
 *
 * Gives every Paperclip, OpenClaw, and Emdash agent instant CLI access to:
 *   1. Deterministic Task -> Skill + Rule + MCP Server Routing (`route`)
 *   2. MCP Server & Gateway Namespace Discovery (`route-mcp`)
 *   3. Full-Text Skill, Reference Doc, Rule, Agent & Command Search (`search-skills`)
 *   4. On-Demand Skill & Section Loading (`load-skill`)
 *   5. Authoritative Emdash Doctrine Rule Lookup (`find-rule`)
 *   6. Live Paperclip MCP Gateway Tool Listing (`list-tools [filter]`)
 *   7. Live Paperclip MCP Gateway Tool Execution (`call <tool> '<json>'`)
 */
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { parseArgs } from 'node:util';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function resolveSkillsRoot(): string {
  if (process.env.SKILLS_GATEWAY_ROOT) {
    return path.resolve(process.env.SKILLS_GATEWAY_ROOT);
  }
  const candidates = [
    path.resolve(__dirname, '..'),
    path.join(os.homedir(), 'ai/repos/agent-skills'),
    path.join(os.homedir(), '.agentskills'),
  ];
  for (const c of candidates) {
    if (
      existsSync(path.join(c, 'rules')) &&
      existsSync(path.join(c, 'mcp-servers/skills-gateway-mcp'))
    ) {
      return c;
    }
  }
  return candidates[0];
}

interface GatewayCredentials {
  url: string;
  token: string;
}

function gatewayUrl(value: string) {
  const target = new URL(value);
  if (!['http:', 'https:'].includes(target.protocol)) throw new Error('Unsupported gateway URL');
  if (target.hostname === 'swarml.ink') {
    target.protocol = 'http:';
    target.host = '127.0.0.1:3100';
  }
  return target.href;
}

function resolveGatewayCredentials(): GatewayCredentials {
  const envUrl = process.env.PAPERCLIP_MCP_GATEWAY_URL?.trim();
  const envToken = process.env.PAPERCLIP_MCP_GATEWAY_TOKEN?.trim();
  if (!!envUrl !== !!envToken) throw new Error('Provide both gateway settings');
  if (envUrl && envToken) {
    return {
      url: gatewayUrl(envUrl),
      token: envToken.replace(/^Bearer\s+/i, ''),
    };
  }
  const fallbackFiles = [
    path.join(os.homedir(), '.openclaw/workspace/paperclip-mcp-servers.json'),
    path.join(os.homedir(), '.config/agent-fleet/paperclip-mcp-servers.json'),
  ];
  for (const f of fallbackFiles) {
    if (!existsSync(f)) continue;
    try {
      const parsed = JSON.parse(readFileSync(f, 'utf8')) as {
        mcpServers?: Record<string, { url?: string; headers?: Record<string, string> }>;
      };
      const entry = parsed.mcpServers?.['paperclip-assigned'];
      if (entry?.url) {
        const rawAuth = entry.headers?.Authorization ?? entry.headers?.authorization ?? '';
        if (!rawAuth.trim()) continue;
        return {
          url: gatewayUrl(entry.url),
          token: rawAuth.replace(/^Bearer\s+/i, ''),
        };
      }
    } catch {
      // continue
    }
  }
  throw new Error('Provide both gateway settings or configure paperclip-assigned.');
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function rpcResult(text: string, id: number, allowNotification = false) {
  let message: unknown;
  try {
    message = JSON.parse(text);
  } catch {
    throw new Error('Invalid gateway JSON');
  }
  if (!record(message) || message.jsonrpc !== '2.0') throw new Error('Invalid gateway reply');
  if (allowNotification && typeof message.method === 'string' && !('id' in message)) return;
  if (message.id !== id || 'method' in message || 'result' in message === 'error' in message)
    throw new Error('Unexpected gateway reply');
  if ('error' in message) {
    const code = record(message.error) ? message.error.code : null;
    throw new Error('MCP Gateway RPC error ' + (Number.isInteger(code) ? code : 'unknown'));
  }
  if (!record(message.result)) throw new Error('Invalid gateway result');
  return message.result;
}

async function streamedResult(response: Response, id: number) {
  if (!response.body) throw new Error('Missing response stream');
  let pending = '';
  let data: string[] = [];
  let previousCR = false;
  for await (const chunk of response.body.pipeThrough(new TextDecoderStream())) {
    const lines = (previousCR && chunk.startsWith('\n') ? chunk.slice(1) : chunk).split(
      /\r\n|\r|\n/,
    );
    previousCR = chunk.endsWith('\r');
    lines[0] = pending + lines[0];
    pending = lines.pop() ?? '';
    for (const line of lines) {
      if (line === 'data' || line.startsWith('data:')) data.push(line.slice(5).replace(/^ /, ''));
      if (line || !data.length) continue;
      const payload = data.join('\n');
      data = [];
      if (!payload) continue;
      const result = rpcResult(payload, id, true);
      if (result) return result;
    }
  }
  throw new Error('No matching response in gateway stream');
}

let sequence = 0;

async function callMcpGatewayRpc(
  method: string,
  params: Record<string, unknown> = {},
): Promise<Record<string, unknown>> {
  const id = ++sequence;
  const { url, token } = resolveGatewayCredentials();
  const res = await fetch(url, {
    method: 'POST',
    redirect: 'error',
    headers: {
      'content-type': 'application/json',
      accept: 'application/json, text/event-stream',
      authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id,
      method,
      params,
    }),
    signal: AbortSignal.timeout(60_000),
  });
  if (!res.ok) {
    await res.body?.cancel();
    throw new Error('MCP Gateway HTTP ' + res.status);
  }
  const type = res.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
  if (type === 'text/event-stream') return streamedResult(res, id);
  if (type !== 'application/json') {
    await res.body?.cancel();
    throw new Error('Unexpected gateway media type');
  }
  const result = rpcResult(await res.text(), id);
  if (!result) throw new Error('Missing gateway result');
  return result;
}

interface Tool {
  name: string;
  description?: string;
}

async function listTools(): Promise<Tool[]> {
  const tools: Tool[] = [];
  const seen = new Set<string>();
  let cursor: string | undefined;
  for (let page = 0; page < 100; page++) {
    const result = await callMcpGatewayRpc('tools/list', cursor ? { cursor } : {});
    if (!Array.isArray(result.tools)) throw new Error('Missing tools list');
    for (const item of result.tools) {
      if (
        !record(item) ||
        typeof item.name !== 'string' ||
        !item.name.trim() ||
        (item.description !== undefined && typeof item.description !== 'string')
      )
        throw new Error('Malformed tool');
      tools.push({ name: item.name, description: item.description });
    }
    if (result.nextCursor === undefined) return tools;
    if (typeof result.nextCursor !== 'string' || !result.nextCursor || seen.has(result.nextCursor))
      throw new Error('Invalid or repeated pagination cursor');
    cursor = result.nextCursor;
    seen.add(cursor);
  }
  throw new Error('Exceeded gateway pagination limit');
}

function options(args: string[], names: string[] = []) {
  const parsed = parseArgs({
    args,
    allowPositionals: true,
    tokens: true,
    options: Object.fromEntries(names.map((name) => [name, { type: 'string' as const }])),
  });
  const values: Record<string, string> = Object.create(null);
  for (const token of parsed.tokens) {
    if (token.kind !== 'option') continue;
    if (!token.value?.trim() || token.name in values)
      throw new Error('Invalid option --' + token.name);
    values[token.name] = token.value.trim();
  }
  return { values, text: parsed.positionals.join(' ').trim() };
}

function printUsage(): void {
  process.stdout.write(
    [
      'paperclip-mcp — Universal Emdash & Paperclip On-Demand Skill, Rule & MCP Router CLI',
      '',
      'Usage:',
      '  paperclip-mcp route "<task prompt>" [--role <agent-role>] [--repo <repo-name>]',
      '  paperclip-mcp route-mcp "<capability or service query>"',
      '  paperclip-mcp search-skills "<query>" [--kind skill|rule|agent|command] [--max 1-25]',
      '  paperclip-mcp load-skill "<name>" [--section "<heading>"]',
      '  paperclip-mcp find-rule "<topic>"',
      '  paperclip-mcp list-tools [filter]',
      '  paperclip-mcp call <tool-name> [\'{"arg":"value"}\']',
      '',
    ].join('\n'),
  );
}

async function main(): Promise<void> {
  const [, , subcommand, ...rest] = process.argv;
  if (!subcommand || subcommand === '--help' || subcommand === '-h' || subcommand === 'help') {
    printUsage();
    return;
  }

  switch (subcommand) {
    case 'list-tools': {
      const filter = options(rest).text.toLowerCase();
      const allTools = await listTools();
      const matched = filter
        ? allTools.filter(
            (t) =>
              t.name.toLowerCase().includes(filter) ||
              (t.description ?? '').toLowerCase().includes(filter),
          )
        : allTools;
      process.stdout.write(
        `Matched ${matched.length} of ${allTools.length} live Paperclip MCP Gateway tools:\n\n`,
      );
      for (const t of matched.slice(0, 120)) {
        const desc = (t.description ?? '').replace(/\s+/g, ' ').trim().slice(0, 140);
        process.stdout.write(`- ${t.name}${desc ? ` — ${desc}` : ''}\n`);
      }
      if (matched.length > 120) {
        process.stdout.write(
          `\n...and ${matched.length - 120} more. Pass a filter to narrow results.\n`,
        );
      }
      return;
    }

    case 'call': {
      const toolName = rest[0]?.trim();
      const rawJson = rest.slice(1).join(' ').trim() || '{}';
      if (!toolName) {
        throw new Error('Usage: paperclip-mcp call <tool-name> [\'{"arg":"value"}\']');
      }
      let parsedArgs: unknown;
      try {
        parsedArgs = JSON.parse(rawJson);
      } catch {
        throw new Error('Expected valid JSON tool arguments');
      }
      if (!record(parsedArgs)) throw new Error('Expected a JSON object for tool arguments');
      const result = await callMcpGatewayRpc('tools/call', {
        name: toolName,
        arguments: parsedArgs,
      });
      if (
        !Array.isArray(result.content) ||
        ('isError' in result && typeof result.isError !== 'boolean')
      )
        throw new Error('Invalid tool response');
      process.stdout.write(JSON.stringify(result, null, 2) + '\n');
      if (result.isError) process.exitCode = 1;
      return;
    }
  }

  if (
    ![
      'route',
      'route-task',
      'route-mcp',
      'route-mcp-servers',
      'search',
      'search-skills',
      'load',
      'load-skill',
      'rule',
      'find-rule',
    ].includes(subcommand)
  )
    throw new Error('Unknown subcommand');
  const root = resolveSkillsRoot();
  const distDir = path.join(root, 'mcp-servers/skills-gateway-mcp/mcp-server/dist');
  const fromGateway = createRequire(path.join(distDir, 'index.js'));
  const indexMod = fromGateway('./index.js') as {
    loadIndex: (r: string) => {
      entries: Array<{
        name: string;
        aliases: string[];
        kind: string;
        path: string;
        description: string;
        sections: string[];
      }>;
    };
    extractSection: (md: string, title: string) => string | null;
    routeTask: (
      entries: unknown[],
      opts: { prompt: string; agent_role?: string; repo_name?: string },
    ) => string;
    formatMcpServerRoutes: (query: string, limit?: number) => string;
    GatewayView: new (idx: unknown) => {
      index: {
        entries: Array<{
          name: string;
          aliases: string[];
          kind: string;
          path: string;
          description: string;
          sections: string[];
        }>;
      };
      names: Map<string, Array<{ name: string; kind: string; path: string; sections: string[] }>>;
    };
  };
  const searchMod = fromGateway('./search.js') as {
    searchEntries: (
      entries: unknown[],
      q: string,
      opts?: { kind?: string; limit?: number },
    ) => unknown[];
    formatHits: (hits: unknown[], q: string) => string;
  };
  const formatMod = fromGateway('./format.js') as {
    findRuleForMeasure: (r: string, entries: unknown[], topic: string, max?: number) => string;
  };

  switch (subcommand) {
    case 'route':
    case 'route-task': {
      const {
        values: { role, repo },
        text: prompt,
      } = options(rest, ['role', 'repo']);
      if (!prompt) {
        throw new Error('Usage: paperclip-mcp route "<task prompt>" [--role <agent-role>]');
      }
      const index = indexMod.loadIndex(root);
      process.stdout.write(
        `${indexMod.routeTask(index.entries, { prompt, agent_role: role, repo_name: repo })}\n`,
      );
      return;
    }

    case 'route-mcp':
    case 'route-mcp-servers': {
      const query = options(rest).text;
      if (!query) {
        throw new Error('Usage: paperclip-mcp route-mcp "<capability or service query>"');
      }
      process.stdout.write(`${indexMod.formatMcpServerRoutes(query, 8)}\n`);
      return;
    }

    case 'search':
    case 'search-skills': {
      const {
        values: { kind, max },
        text: query,
      } = options(rest, ['kind', 'max']);
      if (kind && !['skill', 'rule', 'agent', 'command'].includes(kind))
        throw new Error('Invalid --kind');
      if (max && (!/^[1-9]\d*$/.test(max) || Number(max) > 25))
        throw new Error('Expected --max 1-25');
      const limit = max ? Number(max) : 10;
      if (!query) {
        throw new Error(
          'Usage: paperclip-mcp search-skills "<query>" [--kind skill|rule|agent|command]',
        );
      }
      const index = indexMod.loadIndex(root);
      const hits = searchMod.searchEntries(index.entries, query, { kind, limit });
      if (hits.length === 0) {
        process.stdout.write(`No matches for "${query}". Try broader keywords.\n`);
        return;
      }
      process.stdout.write(
        `${hits.length} result(s) for "${query}":\n\n${searchMod.formatHits(hits, query)}\n`,
      );
      return;
    }

    case 'load':
    case 'load-skill': {
      const {
        values: { section },
        text: requested,
      } = options(rest, ['section']);
      if (!requested) {
        throw new Error('Usage: paperclip-mcp load-skill "<name>" [--section "<heading>"]');
      }
      const index = indexMod.loadIndex(root);
      const view = new indexMod.GatewayView(index);
      const candidates =
        view.names.get(requested) ?? view.names.get(requested.replace(/^\d\d-/, ''));
      if (!candidates || candidates.length === 0) {
        const near = searchMod.searchEntries(index.entries, requested, { limit: 5 }) as Array<{
          entry: { name: string };
        }>;
        const hint = near.length
          ? ` Did you mean: ${near.map((h) => h.entry.name).join(', ')}?`
          : '';
        throw new Error(`No entry named "${requested}".${hint}`);
      }
      const entry =
        candidates.find((e) => e.path === requested) ??
        candidates.find((e) => e.name === requested && e.path.endsWith('/SKILL.md')) ??
        candidates.find((e) => e.name === requested) ??
        candidates[0];
      const { stripFrontmatter } = fromGateway('./index-builder.js') as {
        stripFrontmatter: (source: string) => string;
      };
      let content = stripFrontmatter(readFileSync(path.join(root, entry.path), 'utf8'));
      if (section) {
        const extracted = indexMod.extractSection(content, section);
        if (!extracted) {
          throw new Error(
            `Section "${section}" not found in ${entry.name}. Available: ${entry.sections.slice(0, 20).join(', ')}`,
          );
        }
        content = extracted;
      }
      process.stdout.write(`# ${entry.name} (${entry.kind})\npath: ${entry.path}\n\n${content}\n`);
      return;
    }

    case 'rule':
    case 'find-rule': {
      const topic = options(rest).text;
      if (!topic) {
        throw new Error('Usage: paperclip-mcp find-rule "<topic>"');
      }
      const index = indexMod.loadIndex(root);
      process.stdout.write(`${formatMod.findRuleForMeasure(root, index.entries, topic, 4)}\n`);
      return;
    }
  }
}

main().catch((err) => {
  process.stderr.write(
    `[paperclip-mcp] error: ${err instanceof Error ? err.message : String(err)}\n`,
  );
  process.exitCode = 1;
});
