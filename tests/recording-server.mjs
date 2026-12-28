import { createCallBudget } from '../mcp-servers/github-hardened-mcp/mcp-server/src/rate-limiter.ts';
import * as responseHelpers from '../template/utils/mcp-error-response.ts';
import assert from 'node:assert/strict';
import { stripTypeScriptTypes } from 'node:module';
import { runInNewContext } from 'node:vm';
import { z } from 'zod';

// Only for reviewed repository fixtures. No module loader, SDK transport or network fetch.
export function recordingServer(source, helpers = {}, reply = () => Response.json({ ok: true }), env = {}) {
  const handlers = new Map();
  const requests = [];
  class Server {
    setRequestHandler(kind, fn) { handlers.set(kind, fn); }
  }
  class McpError extends Error {
    constructor(code, message) {
      super(`MCP error ${code}: ${message}`);
      this.code = code;
    }
  }
  const code = source.split(/^async function main\(/m)[0].replace(/^import .*$/gm, '').replace(/^export const /gm, 'const ');
  const schemas = [...source.matchAll(/^export const (\w+InputSchema) =/gm)].map(m => m[1]);
  const parsers = runInNewContext(stripTypeScriptTypes(code) + '\n;({' + schemas.join(',') + '})', {
    ...(source.includes("from './mcp-error-response.js'") ? responseHelpers : {}),
    ...(source.includes("from './rate-limiter.js'") ? { createCallBudget } : {}),
    McpError, ErrorCode: { InvalidParams: -32602 }, AbortSignal, ...helpers, z, Server, CallToolRequestSchema: 'call', ListToolsRequestSchema: 'list',
    URL, URLSearchParams, FormData, Blob, File, atob, btoa, Buffer, AbortController, TextEncoder, TextDecoder, process: { env: { POSTHOG_PERSONAL_API_KEY: 'fixture-posthog', POSTHOG_PROJECT_ID: 'project', POSTHOG_ENVIRONMENT_ID: 'environment', ...env } },
    setTimeout: () => 1, clearTimeout: () => {},
    fetch: async (url, init) => {
      requests.push(new Request(url, init));
      return reply(requests.at(-1));
    },
  });
  return { requests, list: handlers.get('list'), parsers, call: handlers.get('call'), async send(name, args) {
    requests.length = 0;
    const result = await handlers.get('call')({ params: { name, arguments: args } });
    assert.ok(!result.isError, name + ' ' + result.content[0].text);
    assert.equal(requests.length, 1, name);
    return requests[0];
  } };
}
