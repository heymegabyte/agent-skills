# resend-hardened-mcp

This local stdio server exposes 83 tools from a generated snapshot. Use [Resend’s API reference](https://resend.com/docs/api-reference/introduction) to check current fields and endpoint availability. Tool discovery alone cannot verify account access, compatibility or delivery.

## Local call budget

- Set `MCP_STDIO_CALLS_PER_MINUTE` to an integer from 1 to 60000 before launch. Omit it to disable the limit. Invalid values stop startup.
- All tools share one rolling minute per process. Invalid attempts count. Listing tools and rejected excess calls consume no slots.
- Check `isError` for `LOCAL_RATE_LIMITED` and wait at least `retryAfterMs` before retrying. The server never replays a blocked call.
- Restarting resets the window. Coordinate account quotas across processes and follow upstream throttling separately.

## Shipped checks

Paths in this section are relative to [mcp-server](mcp-server/).

| Surface | Implementation |
| --- | --- |
| Resource limits | Each handler checks 65,536 UTF-8 bytes of serialized arguments after protocol parsing. The response helper reads up to 1,048,576 bytes of successful JSON bodies. Both limits use `SIZE_LIMIT_EXCEEDED`. |
| Timeout | Each fetch uses a 30-second abort signal. Check the outcome before retrying a timed-out write. |
| Results | Inspect `isError` and parse the JSON in the first text block for known handlers. Handle transport and protocol errors separately. |
| Errors | `HTTP_ERROR` carries the numeric status. Request or read failures can return `FETCH_ERROR`. Invalid JSON responses use `INVALID_JSON`. A 204 or 205 returns `{}`. |
| Validation | All 83 Zod schemas reject unknown top-level keys. Some nested bodies accept arbitrary fields. Validate provider payloads separately. Invalid tool arguments use `VALIDATION_ERROR`. |

## Operator responsibilities

- Coordinate [team-wide limits](https://resend.com/docs/api-reference/rate-limit) across callers. Handle HTTP 429 with bounded backoff.
- The generated send handlers omit the [Idempotency-Key header](https://resend.com/docs/dashboard/emails/idempotency-keys). Reconcile uncertain sends before retrying. Use an approved idempotent path for automated retries.
- The entrypoint does not invoke `src/audit-log.ts`. Its optional integration needs `AUDIT_DB`, `migrations/0001_mcp_tool_calls.sql` and a handler wrapper.
- Treat results, including addresses, attachments, logs and newly issued keys, as sensitive. The optional `src/scrub-pii.ts` helper masks selected patterns. Keep raw payloads out of logs.
- ⚠️ marks deletion entries in this guide. The generated dispatcher has no confirmation prompt. Require authorization for every write, including sends, publication, credential changes and event triggers.

## Tools in this snapshot

### Emails

- `get-emails` — List emails
- `post-emails` — Send an email
- `get-emails-email-id` — Retrieve a single email
- `patch-emails-email-id` — Reschedule a scheduled email
- `post-emails-email-id-cancel` — Cancel a scheduled email
- `post-emails-batch` — Send up to 100 batch emails
- `get-emails-email-id-attachments` — List attachments for a sent email
- `get-emails-email-id-attachments-attachment-id` — Retrieve a single sent-email attachment
- `get-emails-receiving` — List received emails
- `get-emails-receiving-email-id` — Retrieve a single received email
- `get-emails-receiving-email-id-attachments` — List received-email attachments
- `get-emails-receiving-email-id-attachments-attachment-id` — Retrieve a single received-email attachment

### Domains

- `get-domains` — List domains
- `post-domains` — Create a domain
- `get-domains-domain-id` — Retrieve a single domain
- `patch-domains-domain-id` — Update a domain
- `delete-domains-domain-id` ⚠️ — Remove a domain
- `post-domains-domain-id-verify` — Request domain verification

### API Keys

- `get-api-keys` — List API keys
- `post-api-keys` — Create an API key
- `delete-api-keys-api-key-id` ⚠️ — Remove an API key

### Templates

- `get-templates` — List templates
- `post-templates` — Create a template
- `get-templates-id` — Retrieve a single template
- `patch-templates-id` — Update a template
- `delete-templates-id` ⚠️ — Remove a template
- `post-templates-id-publish` — Publish a template
- `post-templates-id-duplicate` — Duplicate a template

### Audiences & Contacts

Check current [segment](https://resend.com/docs/api-reference/segments/list-segments) and [contact](https://resend.com/docs/api-reference/contacts/list-contacts) operations before relying on the older audience routes.

- `get-audiences` — List audiences
- `post-audiences` — Create an audience
- `get-audiences-id` — Retrieve a single audience
- `delete-audiences-id` ⚠️ — Remove an audience
- `get-contacts` — List contacts
- `post-contacts` — Create a contact
- `get-contacts-id` — Retrieve a contact by ID or email
- `patch-contacts-id` — Update a contact
- `delete-contacts-id` ⚠️ — Remove a contact
- `get-contacts-contact-id-segments` — List segments for a contact
- `post-contacts-contact-id-segments-segment-id` — Add contact to a segment
- `delete-contacts-contact-id-segments-segment-id` ⚠️ — Remove contact from a segment
- `get-contacts-contact-id-topics` — List topics for a contact
- `patch-contacts-contact-id-topics` — Update topics for a contact

### Contact Properties

- `get-contact-properties` — List contact properties
- `post-contact-properties` — Create a contact property
- `get-contact-properties-id` — Retrieve a single contact property
- `patch-contact-properties-id` — Update a contact property
- `delete-contact-properties-id` ⚠️ — Remove a contact property

### Broadcasts

- `get-broadcasts` — List broadcasts
- `post-broadcasts` — Create a broadcast
- `get-broadcasts-id` — Retrieve a single broadcast
- `patch-broadcasts-id` — Update a broadcast
- `delete-broadcasts-id` ⚠️ — Remove a draft broadcast
- `post-broadcasts-id-send` — Send or schedule a broadcast

### Webhooks

- `get-webhooks` — List webhooks
- `post-webhooks` — Create a webhook
- `get-webhooks-webhook-id` — Retrieve a single webhook
- `patch-webhooks-webhook-id` — Update a webhook
- `delete-webhooks-webhook-id` ⚠️ — Remove a webhook

### Segments

- `get-segments` — List segments
- `post-segments` — Create a segment
- `get-segments-id` — Retrieve a single segment
- `delete-segments-id` ⚠️ — Remove a segment

### Topics

- `get-topics` — List topics
- `post-topics` — Create a topic
- `get-topics-id` — Retrieve a single topic
- `patch-topics-id` — Update a topic
- `delete-topics-id` ⚠️ — Remove a topic

### Automations

- `get-automations` — List automations
- `post-automations` — Create an automation
- `get-automations-automation-id` — Retrieve a single automation
- `patch-automations-automation-id` — Update an automation
- `delete-automations-automation-id` ⚠️ — Delete an automation
- `post-automations-automation-id-stop` — Stop an automation
- `get-automations-automation-id-runs` — List automation runs
- `get-automations-automation-id-runs-run-id` — Retrieve a single automation run

### Events

- `get-events` — List events
- `post-events` — Create an event
- `post-events-send` — Send an event
- `get-events-identifier` — Retrieve a single event
- `patch-events-identifier` — Update an event
- `delete-events-identifier` ⚠️ — Delete an event

### Logs

- `get-logs` — List logs
- `get-logs-log-id` — Retrieve a single log

## Local build and discovery

From the repository root, use Node 24 and review the dependency resolution. This nested package has no tracked lockfile. Keep any new install artifacts in a disposable checkout.

```bash
cd mcp-servers/resend-hardened-mcp/mcp-server
npm install --ignore-scripts --no-audit
npm run build
```

In that package directory, run this local smoke check. It initializes the transport, lists tools and closes the client. It makes no tool call and needs no key.

```js
// Run with node --input-type=module on standard input.
import assert from 'node:assert/strict';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const client = new Client({ name: 'inventory-check', version: '1.0.0' });
const transport = new StdioClientTransport({
  command: process.execPath,
  args: ['dist/index.js'],
  env: { API_KEY: '' },
});
try {
  await client.connect(transport);
  const { tools } = await client.listTools();
  assert.equal(tools.length, 83);
  assert.equal(new Set(tools.map(tool => tool.name)).size, 83);
  console.log('83 distinct tools');
} finally {
  await client.close();
}
```

## Claude Code registration

Use a trusted [project MCP configuration](https://code.claude.com/docs/en/mcp). Merge this entry into the existing `.mcp.json` and set the absolute path to the reviewed build. Have the client process obtain `RESEND_API_KEY` from a secret manager. Check that your client permits variable expansion.

```json
{
  "mcpServers": {
    "resend-hardened-mcp": {
      "type": "stdio",
      "command": "node",
      "args": ["/absolute/path/to/mcp-server/dist/index.js"],
      "env": { "API_KEY": "${RESEND_API_KEY}" }
    }
  }
}
```

The adapter reads `API_KEY` and sends it as a bearer credential. Use a [sending-only key with domain restrictions](https://resend.com/docs/dashboard/api-keys/introduction) when appropriate. Leave administrative tools unavailable unless explicitly authorized. Discovery works even with a missing key.

## Migration and rollback

1. Save the current registration securely. Build and verify the candidate in isolation.
2. Disable the old entry before enabling the replacement. Keep both source directories intact.
3. Inspect the selected server and tools with `/mcp`. Avoid live calls during discovery.
4. If checks fail, disable the replacement and restore the previous approved registration.

## Regeneration

From the repository root, supply a reviewed local JSON snapshot of the [Resend OpenAPI specification](https://github.com/resend/resend-openapi). Retain its revision and digest. Use a fresh output directory.

```bash
candidate=$(mktemp -d)
node bin/forge-skill-from-openapi.mjs \
  "${RESEND_SPEC:?Set RESEND_SPEC to the reviewed local file}" \
  "$candidate/resend-hardened-mcp" \
  --name resend-hardened-mcp --target mcp-server --transport stdio --harden
```

Compare generated handlers, public schemas, dependencies, auth and error behavior before adoption. Update the inventory and smoke check together if operations change.

## Provenance

The original generation record dated 2026-06-18 identifies Resend API v1.5.0. The checked-in handlers reference 47 distinct path templates across 83 operations. The original input bytes are required to reproduce that historical generation exactly.
