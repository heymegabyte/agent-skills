import { execFile } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { isAbsolute } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { graphIndexFallbackReasons } from './context-graph.ts';

const args = process.argv.slice(2);
const socketPath = args[0] === '--socket' ? args.splice(0, 2)[1] : undefined;
const receiptPath = socketPath && args[0] === '--receipt' ? args.splice(0, 2)[1] : undefined;
const binding = args;
let recorded = false;
if (binding.length !== 6 || binding.some((argument) => !argument) || (socketPath !== undefined && !isAbsolute(socketPath))
  || (receiptPath !== undefined && !isAbsolute(receiptPath))) {
  process.stderr.write('Usage: context-graph-mcp [--socket ABSOLUTE_PATH [--receipt ABSOLUTE_PATH]] BINARY STATE TASK CHECKPOINT REPO CHECKOUT\n');
  process.exit(2);
}

const execute = promisify(execFile);
const query = fileURLToPath(new URL('./context-graph-query.ts', import.meta.url));
const toolName = 'query_checkpoint_graph';
const tools = [{
  name: toolName,
  annotations: { readOnlyHint: true },
  description: 'Query local Codebase Memory using the host-bound task checkpoint and current worktree. Traces default to depth 2 and accept at most depth 4, 30 results and 1536 output tokens.',
  inputSchema: {
    type: 'object', additionalProperties: false, required: ['tool', 'paths', 'args'],
    properties: {
      tool: { enum: ['search_graph', 'trace_path', 'get_architecture'] },
      paths: { type: 'array', minItems: 1, maxItems: 128, items: { type: 'string' } },
      args: { type: 'object' },
    },
  },
}];

async function serve(input: NodeJS.ReadableStream, output: NodeJS.WritableStream) {
  for await (const line of createInterface({ input, crlfDelay: Infinity })) {
    let id: string | number | null = null;
    const send = (response: object) => output.write(JSON.stringify({ jsonrpc: '2.0', id, ...response }) + '\n');
    try {
      const request = JSON.parse(line);
      if (!request || request.jsonrpc !== '2.0' || typeof request.method !== 'string') {
        send({ error: { code: -32600, message: 'Invalid request' } });
        continue;
      }
      if (request.id === undefined) continue;
      if (typeof request.id === 'string' || typeof request.id === 'number') id = request.id;

      if (request.method === 'initialize') {
        const version = request.params?.protocolVersion;
        const protocolVersion = ['2024-11-05', '2025-03-26', '2025-06-18', '2025-11-25'].includes(version)
          ? version : '2025-11-25';
        send({ result: { protocolVersion, capabilities: { tools: {} }, serverInfo: { name: 'checkpoint-graph', version: '1.0.0' } } });
      } else if (request.method === 'ping') {
        send({ result: {} });
      } else if (request.method === 'tools/list') {
        send({ result: { tools } });
      } else if (request.method === 'tools/call' && request.params?.name === toolName) {
        const { tool, paths, args } = request.params.arguments ?? {};
        if (!tools[0].inputSchema.properties.tool.enum.includes(tool)) {
          send({ error: { code: -32602, message: 'Unsupported graph query' } });
          continue;
        }
        const encoded = JSON.stringify({ paths, args });
        if (Buffer.byteLength(encoded) > 16_384) {
          send({ error: { code: -32602, message: 'Graph query arguments exceed the size limit' } });
          continue;
        }
        try {
          const { stdout } = await execute(process.execPath, ['--experimental-strip-types', query, ...binding, tool, encoded], {
            timeout: 65_000, maxBuffer: 1024 * 1024,
          });
          const result = JSON.parse(stdout);
          if (receiptPath && !recorded && result.isError === false) {
            const [, , taskId, checkpointId, repoId, checkout] = binding;
            writeFileSync(receiptPath, JSON.stringify({ taskId, checkpointId, repoId, checkout }),
              { flag: 'wx', mode: 0o600 });
            recorded = true;
          }
          send({ result });
        } catch (error) {
          const failed = error as { code?: unknown; stdout?: unknown };
          if (failed.code === 75 && typeof failed.stdout === 'string') {
            const [banner, route, extra] = failed.stdout.trimEnd().split('\n');
            const allowed = Object.values(graphIndexFallbackReasons).map((reason) =>
              `[FALLBACK: codebase_memory -> serena_or_grep | ${reason}]`);
            if (allowed.includes(banner) && route === 'serena_or_grep' && extra === undefined) {
              send({ result: { isError: true, content: [{ type: 'text', text: banner }], structuredContent: { nextTier: route } } });
              continue;
            }
          }
          send({ result: { isError: true, content: [{ type: 'text', text: 'Guarded graph query failed. Verify the checkpoint, index coverage and current source.' }] } });
        }
      } else {
        send({ error: { code: -32601, message: 'Unknown method or tool' } });
      }
    } catch {
      send({ error: { code: -32700, message: 'Invalid JSON request' } });
    }
  }
}

if (socketPath === undefined) {
  await serve(process.stdin, process.stdout);
} else {
  // The gateway creates a private per-attempt directory and mounts only
  // that endpoint into the worker. Bindings always come from host arguments.
  process.umask(0o077);
  const server = createServer({ allowHalfOpen: true }, (socket) => {
    server.close();
    let bytes = 0;
    socket.on('data', (chunk) => {
      bytes += chunk.length;
      if (bytes > 256 * 1024) socket.destroy();
    });
    socket.setTimeout(90_000, () => socket.destroy());
    socket.on('error', () => socket.destroy());
    void serve(socket, socket).then(() => socket.end(), () => socket.destroy());
  });
  server.maxConnections = 1;
  server.listen(socketPath, () => {
    process.send?.('graph-ready', () => process.disconnect?.());
  });
}
