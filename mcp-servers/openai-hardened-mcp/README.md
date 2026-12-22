# openai-hardened-mcp

This [stdio server](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports) exposes 12 OpenAI operations. Use it for an approved API integration. Discovery checks the local interface. It cannot confirm account permissions, model availability or billing.

## Local call budget

- Set `MCP_STDIO_CALLS_PER_MINUTE` to an integer from 1 to 60000 before launch. Omit it to disable the limit. Invalid values stop startup.
- All tools share one rolling minute per process. Invalid attempts count. Listing tools and rejected excess calls consume no slots.
- Check `isError` for `LOCAL_RATE_LIMITED` and wait at least `retryAfterMs` before retrying. The server never replays a blocked call.
- Restarting resets the window. Coordinate account quotas across processes and follow upstream throttling separately.

## Tools in this build

The [generated catalog](mcp-server/README.md) lists tools in server order. Compare it with the [pruning policy](.mcp-prune-rules.json) and [active handlers](mcp-server/src/index.ts).

- Text generation uses `createChatCompletion` or the legacy `createCompletion`. This package has no Responses tool. Review the [Responses migration guide](https://developers.openai.com/api/docs/guides/migrate-to-responses) for new projects.
- Other inference tools are `createEmbedding`, `createImage` and `createModeration`.
- Model discovery uses `listModels` with empty arguments or `retrieveModel` with a `model` ID.
- File management uses `listFiles`, `createFile` and `deleteFile`. Confirm the project and file ID before deletion.
- Training tools are `listPaginatedFineTuningJobs` and `createFineTuningJob`. Confirm access, data approval and spend authority before submitting work.

## Local build and discovery

Use Node 24 in a disposable checkout. Review resolved dependencies because this nested package has no tracked lockfile. From the repository root run the following commands.

```bash
cd mcp-servers/openai-hardened-mcp/mcp-server
npm install --ignore-scripts --no-audit
npm run build
```

Stay in that directory. Run the following JavaScript through `node --input-type=module` on standard input. It uses the installed SDK to list tools without a credential or a provider request.

```js
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const policy = JSON.parse(readFileSync('../.mcp-prune-rules.json', 'utf8'));
const client = new Client({ name: 'inventory-check', version: '1.0.0' });
try {
  await client.connect(new StdioClientTransport({
    command: process.execPath,
    args: ['dist/index.js'],
    env: { API_KEY: '' },
  }));
  const { tools, nextCursor } = await client.listTools();
  assert.equal(nextCursor, undefined);
  const names = tools.map(tool => tool.name);
  assert.equal(names.length, 12);
  assert.equal(new Set(names).size, 12);
  assert.deepEqual([...names].sort(), [...policy.allowlist].sort());
  console.log(names);
} finally {
  await client.close();
}
```

## Claude Code registration

Use an approved secret manager to inject a dedicated, scoped OpenAI API key into the client process as `OPENAI_MCP_API_KEY`. The server reads `API_KEY` and sends it as a [bearer credential](https://developers.openai.com/api/reference/overview). Keep the value out of source control and shell history.

After reviewing the build, merge this entry into a trusted project's [`.mcp.json`](https://code.claude.com/docs/en/mcp). Replace the absolute path and ensure the client expands the environment variable.

```json
{
  "mcpServers": {
    "openai-hardened-mcp": {
      "type": "stdio",
      "command": "node",
      "args": ["/absolute/path/to/openai-hardened-mcp/mcp-server/dist/index.js"],
      "env": { "API_KEY": "${OPENAI_MCP_API_KEY}" }
    }
  }
}
```

## Request and response limits

- Unknown top-level keys fail validation. Several `body` fields are open records. Check each endpoint's required fields before calling it.
- The handler caps serialized arguments at 65,536 UTF-8 bytes. For [file uploads](https://developers.openai.com/api/reference/resources/files/methods/create), use the argument shape below. The base64 text and JSON overhead both count toward the cap. The handler builds multipart data in memory.
- The [response helper](mcp-server/src/mcp-error-response.ts) reads up to 1,048,576 bytes of successful response data with a 30-second fetch deadline. Large image and embedding results can exceed this budget. Request JSON and leave streaming disabled.
- Audit logging and PII scrubbing are separate support modules. The stdio handlers do not invoke them. Restrict client permissions and keep sensitive data out of logs.

Example `createFile` arguments with a synthetic text file containing `hello` and a newline. This example is for local inspection only.

```json
{
  "body": {
    "file": { "filename": "example.txt", "base64": "aGVsbG8K" },
    "purpose": "user_data"
  }
}
```

## Handling failures

Check for protocol errors first. For a [tool result](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), inspect `isError` and decode the JSON in `content[0].text`. A successful 204 or 205 produces `{}`.

- `VALIDATION_ERROR` and `SIZE_LIMIT_EXCEEDED` require inspecting the arguments or response size.
- `HTTP_ERROR` includes a numeric status. Follow the [provider error guide](https://developers.openai.com/api/docs/guides/error-codes).
- `FETCH_ERROR` and `INVALID_JSON` leave the remote outcome uncertain. Confirm existing files or jobs before repeating a write.

## Migration and regeneration

1. Save the current registration securely. Disable the old entry, enable the candidate and check the selected server with `/mcp`. Restore the previous approved registration if discovery fails. Keep both source directories intact.
2. For regeneration, pin a reviewed [OpenAPI snapshot](https://github.com/openai/openai-openapi) and record its digest. Generate into a new directory with the repository's `bin/forge-skill-from-openapi.mjs` using `--target mcp-server --transport stdio --harden`.
3. Compare advertised tools and handlers against the allowlist. Review auth, multipart conversion, limits and errors before replacing any files. The historical count of 242 in the policy describes the original input, not today's provider API.
4. From the repository root, run `node bin/validate-mcp-tools.mjs --server=openai-hardened-mcp` and `npm run check:mcp-catalog`. Repeat offline discovery before enabling a replacement.
