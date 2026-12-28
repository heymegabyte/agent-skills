/** Transport for the configured Gmail MCP connector. No account discovery or retries. */
import { randomUUID } from 'node:crypto';

const endpoint = 'https://mcp-proxy.anthropic.com/v1/mcp/mcpsrv_01QPHJFoUE19dgRRxyLMTXuJ';
const byteLimit = 4 * 1024 * 1024;

export function object(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

interface ToolReply {
  content: { type: 'text'; text: string }[];
  structuredContent?: Record<string, unknown>;
}

function validate(value: unknown, id: string): ToolReply {
  if (!object(value) || value.jsonrpc !== '2.0' || value.id !== id || 'error' in value ||
      !object(value.result)) throw new Error('Unconfirmed Gmail RPC.');
  const { content, isError, structuredContent } = value.result;
  if ((isError !== undefined && isError !== false) || !Array.isArray(content) || !content.length ||
      (structuredContent !== undefined && !object(structuredContent))) throw new Error('Gmail tool failed.');
  const parts = content.map(part => {
    if (!object(part) || part.type !== 'text' || typeof part.text !== 'string') {
      throw new Error('Invalid Gmail text content.');
    }
    return { type: 'text' as const, text: part.text };
  });
  return { content: parts, ...(structuredContent && { structuredContent }) };
}

async function readReply(response: Response, id: string): Promise<ToolReply> {
  const type = response.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase();
  if (!response.ok || !response.body || (type !== 'application/json' && type !== 'text/event-stream')) {
    void response.body?.cancel().catch(() => {});
    throw new Error('Unexpected Gmail response.');
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let remaining = byteLimit;
  let buffer = '';
  let previousCR = false;
  try {
    while (true) {
      const { done, value } = await reader.read();
      remaining -= value?.byteLength ?? 0;
      if (remaining < 0) throw new Error('Gmail response too large.');
      let chunk = decoder.decode(value, { stream: !done });
      if (type === 'application/json') {
        buffer += chunk;
        if (done) return validate(JSON.parse(buffer), id);
        continue;
      }
      // CR ends a line immediately. A following LF belongs to that same ending,
      // even if the two bytes arrive in separate reads.
      if (chunk) {
        if (previousCR && chunk.startsWith('\n')) chunk = chunk.slice(1);
        previousCR = chunk.endsWith('\r');
      }
      let start = Math.max(0, buffer.length - 1);
      buffer += chunk.replace(/\r\n?/g, '\n');
      let boundary;
      while ((boundary = buffer.indexOf('\n\n', start)) !== -1) {
        const event = buffer.slice(0, boundary);
        buffer = buffer.slice(boundary + 2);
        start = 0;
        const data = event.split('\n').filter(line => line === 'data' || line.startsWith('data:'))
          .map(line => line.slice(5).replace(/^ /, '')).join('\n');
        if (!data) continue;
        const message: unknown = JSON.parse(data);
        if (object(message) && message.jsonrpc === '2.0' && typeof message.method === 'string' &&
            !('id' in message) && !('result' in message) && !('error' in message)) continue;
        return validate(message, id);
      }
      if (done) throw new Error('Missing Gmail response.');
    }
  } finally {
    void reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

export function gmailClient() {
  const token = process.env.GMAIL_MCP_OAUTH_TOKEN?.trim();
  if (!token || (process.env.GMAIL_MCP_PROXY_URL && process.env.GMAIL_MCP_PROXY_URL !== endpoint)) {
    throw new Error('Configure GMAIL_MCP_OAUTH_TOKEN for the approved Gmail proxy.');
  }
  const sessionId = randomUUID();
  return async (name: string, args: Record<string, unknown>) => {
    const id = randomUUID();
    try {
      const response = await fetch(endpoint, {
        method: 'POST', redirect: 'error', signal: AbortSignal.timeout(25_000),
        headers: {
          Authorization: 'Bearer ' + token,
          'Content-Type': 'application/json', Accept: 'application/json, text/event-stream',
          'X-Mcp-Client-Session-Id': sessionId,
          'anthropic-version': '2023-06-01', 'anthropic-beta': 'mcp-servers-2025-12-04',
        },
        body: JSON.stringify({ jsonrpc: '2.0', id, method: 'tools/call', params: { name, arguments: args } }),
      });
      return await readReply(response, id);
    } catch {
      throw new Error('Gmail response could not be verified. Check the mailbox before retrying.');
    }
  };
}
