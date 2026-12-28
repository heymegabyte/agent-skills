---
name: "cf-agents-do-pattern"
priority: 2
pack: "architecture"
triggers:
  - "agent"
  - "durable object"
  - "DO"
  - "stateful"
  - "websocket"
  - "RPC"
paths:
  - "**/wrangler.{toml,jsonc}"
  - "**/durable*"
  - "**/agents/**"
---

# Cloudflare Agents on Durable Objects

Use one agent instance per authorized collaboration boundary. Separate customers and private conversations. A Durable Object provides instance-local storage and coordination. The application still owns authorization.

## Routing and state

- Authenticate both HTTP and WebSocket requests, validate browser origins and authorize membership before routing to the instance. Derive the name from verified tenant and room identifiers.
- Bind an authenticated principal to each connection and recheck authorization on calls and after hibernation. Handle revocation for existing subscribers.
- Assume synchronized state is visible to connected clients. Publish only fields shared by the entire room. Store sensitive data separately and return authorized projections.
- Hibernation discards volatile memory. Restore required state from storage and measure requests, duration and storage separately.

## Typed RPC and SQLite

This read-only example assumes a dedicated room where every authorized participant may read the public status of every order. Initialize the local schema before reading. Perform the routing checks above before exposing this class.

```ts
import { Agent, callable } from 'agents'
import { z } from 'zod'

export class OrderAgent extends Agent<Env> {
  @callable()
  async getStatus(input: unknown) {
    const id = z.string().min(1).max(128).parse(input)
    const rows = this.sql<{ status: string }>`
      SELECT status FROM orders WHERE id = ${id} LIMIT 1
    `
    return rows[0]?.status ?? null
  }
}
```

- On the client, use `agent.stub.getStatus(orderId)` with a typed [useAgent](https://developers.cloudflare.com/agents/api-reference/client-sdk/) connection. Establish connections only in the browser and close them on scope changes.
- Use bound values in agent SQL and a scoped shared store for cross-room relationships. Keep server-only methods outside the callable surface.
- A missing row must never become a fabricated order confirmation. Verify processor state before reporting fulfillment.

## Tools and approval

1. Authorize each server tool against the verified caller. Validate arguments with Zod and constrain outbound destinations.
2. Treat client results such as timezone preferences as untrusted. Verify tool call identity and reject duplicate or expired responses.
3. Bind consequential approvals to actor, tenant, action and exact arguments. Recheck at execution and deduplicate external effects. A model-generated approval field grants no authority.

## Scheduling

Use `await this.schedule(30, 'sendReminder', { reminderId })` for a validated 30-second delay with an implemented callback. For a specific time pass a validated future Date. Confirm time zones and permitted recurrence before accepting a cron expression. Never pass an arbitrary tool object as the schedule.

On execution reload the record, check current authorization and mark completion durably. Handle cancellation and retry safely. Use [Workflows](cf-workflows-pattern.md) for multi-step recovery.

## Wrangler configuration

For a new deployment export the class and configure a matching binding. Inspect existing migrations before appending a new unique tag.

```jsonc
{
  "durable_objects": {
    "bindings": [{ "name": "OrderAgent", "class_name": "OrderAgent" }]
  },
  "migrations": [
    { "tag": "v1", "new_sqlite_classes": ["OrderAgent"] }
  ]
}
```

Test denied connections, tenant isolation, stale membership, malformed arguments, SQL persistence after wake, lost acknowledgments and duplicate callbacks. Verify supported agent and chat APIs against the installed SDK.
