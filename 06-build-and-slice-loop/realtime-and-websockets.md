---
name: "Realtime and WebSockets"
version: "3.0.0"
updated: "2026-12-21"
description: "Use scoped Cloudflare Durable Object rooms with hibernation, safe reconnects, presence, typing and cursors in React."
---

# Realtime and WebSockets

## Worker router

- On `GET /api/realtime/room/:roomId`, require WSS in production. Validate the upgrade, allowlist exact browser origins and verify the session. Origin alone cannot establish identity.
- Validate the room ID, load current membership and reject unauthorized joins before connecting. Never accept user IDs, display names or tokens from query parameters.
- Derive a stable Durable Object name from the authorized tenant and room, for example `JSON.stringify([tenantId, roomId])`. Forward a clean internal upgrade with server-derived identity. Discard caller-supplied identity headers.

## Wrangler configuration

Export the Durable Object class from the Worker entry point. For a **new** SQLite-backed room in a new migration history, use this Wrangler TOML fragment.

```toml
[[durable_objects.bindings]]
name = "ROOM"
class_name = "Room"

[[migrations]]
tag = "v1"
new_sqlite_classes = ["Room"]
```

For existing deployments inspect [migration history](https://developers.cloudflare.com/durable-objects/reference/durable-objects-migrations/) and append required changes with unique tags. Preserve existing class storage.

## Durable Object lifecycle

1. Create a WebSocket pair, call `this.ctx.acceptWebSocket(server)` and return status 101 with the client socket. Keep standard `accept()` separate from the [hibernation API](https://developers.cloudflare.com/durable-objects/best-practices/websockets/).
2. Attach a small versioned session reference with `serializeAttachment`. Never store credentials. Restore connections from `this.ctx.getWebSockets()` and validate `deserializeAttachment()` after wake.
3. In `webSocketMessage` recheck session validity and room permissions. Close missing, expired or revoked sessions and prevent further broadcasts to them. Apply revocation to idle recipients too.
4. Limit message bytes and rate before parsing. Reject unexpected binary frames, malformed JSON and unknown types. Validate the payload below before broadcasting with server-assigned sender and sequence.
5. Handle `webSocketClose` and `webSocketError` idempotently. Count a person present while any authorized socket remains. Persist durable events separately from transient presence.

## Typing and live cursors

```ts
import { z } from 'zod';

const position = z.number().min(0).max(1);
const roomSignal = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('typing'), active: z.boolean() }),
  z.strictObject({ type: z.literal('cursor'), x: position, y: position }),
]);
```

- Send typing start on change, stop after two idle seconds and expire lost stop signals on receivers. Clear timers on unmount.
- Normalize coordinates to the shared canvas. Throttle updates, drop stale cursors under backpressure and avoid transmitting text or private pointer locations.

## React reconnection and verification

- In a React effect scoped to room and session, own one active socket and retry timer. Clean up listeners, socket and timers on teardown. Ignore callbacks from earlier connections.
- Use jittered exponential backoff with a five-retry limit for transient failures. Stop on logout, policy failure or intentional close. Offer manual retry after exhaustion.
- On reconnect request a fresh snapshot or authorized events since the last acknowledged sequence. Deduplicate repeats and resync on gaps.
- Test two tenants with equal room IDs, multiple tabs, forced hibernation, malformed frames, revocation during inactivity and rapid navigation. Measure request and duration charges under representative traffic.
