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
if (
  binding.length !== 6 ||
  binding.some((argument) => !argument) ||
  (socketPath !== undefined && !isAbsolute(socketPath)) ||
  (receiptPath !== undefined && !isAbsolute(receiptPath))
) {
  process.stderr.write(
    'Usage: context-graph-mcp [--socket ABSOLUTE_PATH [--receipt ABSOLUTE_PATH]] BINARY STATE TASK CHECKPOINT REPO CHECKOUT\n',
  );
  process.exit(2);
}

const execute = promisify(execFile);
const query = fileURLToPath(new URL('./context-graph-query.ts', import.meta.url));
const toolName = 'query_checkpoint_graph';
const tools = [
  {
    name: toolName,
    annotations: { readOnlyHint: true },
    description:
      'Query local Codebase Memory using the host-bound task checkpoint and current worktree. Traces default to depth 2 and accept at most depth 4, 30 results and 1536 output tokens.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['tool', 'paths', 'args'],
      properties: {
        tool: { enum: ['search_graph', 'trace_path', 'get_architecture'] },
        paths: {
          type: 'array',
          minItems: 1,
          maxItems: 128,
          items: { type: 'string', minLength: 1 },
        },
        args: { type: 'object' },
      },
    },
  },
];

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function validPath(path: unknown): boolean {
  return (
    typeof path === 'string' &&
    path.length > 0 &&
    !isAbsolute(path) &&
    !path.includes('\0') &&
    !path.split(/[\\/]/).includes('..')
  );
}

function graphResult(stdout: string) {
  const result: unknown = JSON.parse(stdout);
  if (!record(result) || result.isError !== false) throw new Error('Graph query failed');
  const data = result.structuredContent;
  if (data !== undefined && !record(data)) throw new Error('Invalid graph data');
  if (result.content === undefined && data !== undefined) {
    result.content = [{ type: 'text', text: JSON.stringify(data) }];
  }
  if (
    !Array.isArray(result.content) ||
    result.content.length === 0 ||
    !result.content.every(
      (item) => record(item) && item.type === 'text' && typeof item.text === 'string',
    )
  ) {
    throw new Error('Invalid graph content');
  }
  return result;
}

async function serve(input: NodeJS.ReadableStream, output: NodeJS.WritableStream) {
  for await (const line of createInterface({ input, crlfDelay: Infinity })) {
    let id: string | number | null = null;
    const send = (response: object) =>
      output.write(JSON.stringify({ jsonrpc: '2.0', id, ...response }) + '\n');
    let request: unknown;
    try {
      request = JSON.parse(line);
    } catch {
      send({ error: { code: -32700, message: 'Invalid JSON request' } });
      continue;
    }
    try {
      if (!record(request) || request.jsonrpc !== '2.0' || typeof request.method !== 'string') {
        send({ error: { code: -32600, message: 'Invalid request' } });
        continue;
      }
      if (request.id === undefined) continue;
      if (
        typeof request.id !== 'string' &&
        !(typeof request.id === 'number' && Number.isSafeInteger(request.id))
      ) {
        send({ error: { code: -32600, message: 'Invalid request ID' } });
        continue;
      }
      id = request.id;
      const params = request.params;
      if (params !== undefined && !record(params)) {
        send({ error: { code: -32602, message: 'Expected named parameters' } });
        continue;
      }
      if (request.method === 'initialize') {
        const version = params?.protocolVersion;
        if (typeof version !== 'string' || !version.trim()) {
          send({ error: { code: -32602, message: 'Expected a protocol version' } });
          continue;
        }
        const protocolVersion = ['2024-11-05', '2025-03-26', '2025-06-18', '2025-11-25'].includes(
          version,
        )
          ? version
          : '2025-11-25';
        send({
          result: {
            protocolVersion,
            capabilities: { tools: {} },
            serverInfo: { name: 'checkpoint-graph', version: '1.0.0' },
          },
        });
      } else if (request.method === 'ping') {
        send({ result: {} });
      } else if (request.method === 'tools/list') {
        send({ result: { tools } });
      } else if (request.method === 'tools/call') {
        if (params?.name !== toolName) {
          send({ error: { code: -32602, message: 'Unknown graph tool' } });
          continue;
        }
        const input = params.arguments;
        const schema = tools[0].inputSchema;
        if (
          !record(input) ||
          Object.keys(input).some((key) => !Object.hasOwn(schema.properties, key))
        ) {
          send({ error: { code: -32602, message: 'Invalid graph arguments' } });
          continue;
        }
        const { tool, paths, args } = input;
        if (typeof tool !== 'string' || !schema.properties.tool.enum.includes(tool)) {
          send({ error: { code: -32602, message: 'Unsupported graph query' } });
          continue;
        }
        if (
          !Array.isArray(paths) ||
          paths.length < schema.properties.paths.minItems ||
          paths.length > schema.properties.paths.maxItems ||
          !paths.every(validPath) ||
          !record(args)
        ) {
          send({
            error: { code: -32602, message: 'Expected relative paths and a graph argument object' },
          });
          continue;
        }
        const encoded = JSON.stringify({ paths, args });
        if (Buffer.byteLength(encoded) > 16_384) {
          send({ error: { code: -32602, message: 'Graph query arguments exceed the size limit' } });
          continue;
        }
        try {
          const { stdout } = await execute(
            process.execPath,
            ['--experimental-strip-types', query, ...binding, tool, encoded],
            {
              timeout: 65_000,
              maxBuffer: 1024 * 1024,
            },
          );
          const result = graphResult(stdout);
          if (receiptPath && !recorded) {
            const [, , taskId, checkpointId, repoId, checkout] = binding;
            writeFileSync(receiptPath, JSON.stringify({ taskId, checkpointId, repoId, checkout }), {
              flag: 'wx',
              mode: 0o600,
            });
            recorded = true;
          }
          send({ result });
        } catch (error) {
          const failed = error as { code?: unknown; stdout?: unknown };
          if (failed.code === 75 && typeof failed.stdout === 'string') {
            const [banner, route, extra] = failed.stdout.trimEnd().split('\n');
            const allowed = Object.values(graphIndexFallbackReasons).map(
              (reason) => `[FALLBACK: codebase_memory -> serena_or_grep | ${reason}]`,
            );
            if (allowed.includes(banner) && route === 'serena_or_grep' && extra === undefined) {
              send({
                result: {
                  isError: true,
                  content: [{ type: 'text', text: banner }],
                  structuredContent: { nextTier: route },
                },
              });
              continue;
            }
          }
          send({
            result: {
              isError: true,
              content: [
                {
                  type: 'text',
                  text: 'Guarded graph query failed. Verify the checkpoint, index coverage and current source.',
                },
              ],
            },
          });
        }
      } else {
        send({ error: { code: -32601, message: 'Unknown method' } });
      }
    } catch {
      send({ error: { code: -32603, message: 'Internal graph adapter error' } });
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
    void serve(socket, socket).then(
      () => socket.end(),
      () => socket.destroy(),
    );
  });
  server.maxConnections = 1;
  server.listen(socketPath, () => {
    process.send?.('graph-ready', () => process.disconnect?.());
  });
}
