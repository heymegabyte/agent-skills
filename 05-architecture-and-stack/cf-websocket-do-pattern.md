---
skill: cf-websocket-do-pattern
version: 2.0.0
tags: [cloudflare, durable-objects, websocket, realtime, hibernation]
cross-links: [cf-agents-do-pattern, hono-api]
---

# WebSocket rooms with Durable Objects

## Route one room per object

- Use a stable, globally scoped room identifier. Resolve membership and permission for the requested room in the application before calling `connectRoom`. The membership record supplies both IDs. Use short, opaque ASCII identifiers.
- In a Hono handler pass `c.req.raw`, `c.env` and the approved membership record. Return the upgrade response unchanged. Keep the object endpoint internal to the binding.
- The JavaScript example uses a single class with one handler per event. For a TypeScript project generate binding types with Wrangler and validate the membership and message schemas at the boundaries.

```js
import { DurableObject } from 'cloudflare:workers';

const identifier = value => typeof value === 'string' && /^[A-Za-z0-9_-]{1,80}$/.test(value);
const upgrade = request => request.method === 'GET' &&
  request.headers.get('Upgrade')?.toLowerCase() === 'websocket';

export function connectRoom(request, env, approved) {
  if (!upgrade(request)) return new Response('WebSocket required', { status: 426 });
  if (!identifier(approved?.room) || !identifier(approved?.member))
    return new Response('Membership required', { status: 403 });
  const room = env.ROOM.getByName(approved.room);
  return room.fetch(new Request('https://room.internal/connect', {
    headers: { Upgrade: 'websocket', 'x-member': approved.member }
  }));
}

export class RoomDO extends DurableObject {
  fetch(request) {
    if (new URL(request.url).pathname !== '/connect') return new Response(null, { status: 404 });
    if (!upgrade(request)) return new Response(null, { status: 426 });
    const member = request.headers.get('x-member');
    if (!identifier(member)) return new Response(null, { status: 403 });
    if (this.ctx.getWebSockets().length >= 100) return new Response('Full', { status: 503 });
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ member, count: 0, since: Date.now() });
    this.presence();
    return new Response(null, { status: 101, webSocket: client });
  }

  members(exclude) {
    const members = new Set();
    for (const peer of this.ctx.getWebSockets()) {
      if (peer === exclude || peer.readyState !== 1) continue;
      const id = peer.deserializeAttachment()?.member;
      if (identifier(id)) members.add(id);
    }
    return [...members].sort();
  }

  broadcast(event, exclude) {
    const text = JSON.stringify(event);
    let failed = 0;
    for (const peer of this.ctx.getWebSockets()) {
      if (peer === exclude || peer.readyState !== 1) continue;
      try { peer.send(text); } catch { failed++; }
    }
    if (failed) console.warn('Room send failures', failed);
  }

  presence(exclude) {
    this.broadcast({ type: 'presence', members: this.members(exclude) }, exclude);
  }

  webSocketMessage(socket, raw) {
    const meta = socket.deserializeAttachment();
    if (!identifier(meta?.member) || !Number.isSafeInteger(meta.count) || !Number.isFinite(meta.since))
      return socket.close(1008, 'invalid membership');
    const now = Date.now();
    if (now - meta.since >= 10000) {
      meta.count = 0;
      meta.since = now;
    }
    if (++meta.count > 50) return socket.close(1008, 'rate limit');
    socket.serializeAttachment(meta);
    if (meta.count === 40) socket.send(JSON.stringify({ type: 'warn', code: 'rate' }));
    if (typeof raw !== 'string' || raw.length > 4096 || new TextEncoder().encode(raw).length > 4096) return;
    let data;
    try { data = JSON.parse(raw); } catch { return; }
    if (data?.type !== 'chat' || typeof data.text !== 'string' || !data.text.trim()) return;
    this.broadcast({ type: 'chat', from: meta.member, text: data.text }, socket);
  }

  webSocketClose(socket) {
    if (socket.readyState !== 3) socket.close();
    this.presence(socket);
  }

  webSocketError(socket) {
    console.warn('Room connection error');
    if (socket.readyState === 1) socket.close(1011, 'connection error');
    this.presence(socket);
  }
}
```

## Hibernation and presence

- Use `acceptWebSocket` for an incoming hibernatable socket. Avoid ordinary `accept()` on that server endpoint. When eligible, the runtime can evict the object and keep its accepted connections. Duration billing pauses during hibernation. Requests and other charges can still apply.
- Reconstruct presence from open sockets and validated attachments on each wake. A member with two devices appears once. A leave snapshot excludes the departing connection even if it still appears during the close callback.
- Attach only compact connection state. Re-serialize mutations. Plan attachment compatibility across releases. Store durable messages, sequence numbers and recovery cursors in storage when delivery matters.
- Respond to the close handshake on hibernatable sockets. Do not echo a reserved close code such as 1006. Treat close and error notifications as possibly overlapping. Repeated snapshots must be safe to apply.
- Use a runtime auto-response for a fixed heartbeat if required. Avoid unnecessary polling timers. If presence expires by activity, use one object alarm, reconcile timestamps on wake and reschedule only while needed. Alarm delivery can repeat.

## Traffic and delivery

- The example sets a local cap of 100 sockets and a 4,096-byte UTF-8 frame budget for text messages. Count invalid frames toward the same 50-message window. Warn at 40 and close at 51 within ten seconds. Measure actual application traffic before choosing thresholds.
- This is a per-connection policy. Recheck membership changes, aggregate volume, queue depth and broadcast costs separately. Do not treat a successful send as delivery confirmation.
- Chat goes to other open peers. Treat local echo as pending until acknowledged when confirmation matters. Use bounded queues and explicit recovery on gaps. Coalesce cursor updates and send a fresh snapshot after reconnecting. Collaborative editing needs its own merge semantics.

## Browser reconnection

The client owns exactly one connection at a time. Supply a factory that creates a browser WebSocket, an event consumer and optional timer dependencies. Dispose the watcher on navigation or room change.

```js
export function watchRoom(create, receive, {
  later = setTimeout, clear = clearTimeout, random = Math.random
} = {}) {
  let stopped = false;
  let socket;
  let timer;
  let attempts = 0;
  function connect() {
    if (stopped) return;
    const current = create();
    socket = current;
    current.onmessage = event => {
      if (stopped || current !== socket || typeof event.data !== 'string') return;
      let value;
      try { value = JSON.parse(event.data); } catch { return; }
      if (!['presence','chat','warn'].includes(value?.type)) return;
      if (value.type === 'presence') attempts = 0;
      receive(value);
    };
    current.onclose = event => {
      if (stopped || current !== socket) return;
      socket = undefined;
      if (![1001,1006,1011,1012,1013].includes(event.code) || attempts >= 8) {
        receive({ type: 'stopped', code: event.code });
        return;
      }
      const cap = Math.min(30000, 500 * 2 ** attempts++);
      timer = later(connect, Math.floor(random() * cap));
      receive({ type: 'retry', attempt: attempts });
    };
  }
  connect();
  return () => {
    stopped = true;
    if (timer !== undefined) clear(timer);
    if (socket && socket.readyState < 2) socket.close(1000, 'leaving');
  };
}
```

- Retry only the listed transient codes. Normal closure, policy errors and private application codes stop automatic attempts. Show progress and allow a deliberate retry after the underlying issue is resolved.
- Validate incoming frame shapes before displaying them. Monitor client `bufferedAmount` before accepting further sends. A fresh presence snapshot resets the consecutive failure budget. Recover durable content independently.

## Configure and verify

For a new Worker using declarative [class exports](https://developers.cloudflare.com/durable-objects/reference/durable-objects-migrations/), export `RoomDO` from the entry module and merge these fields into its Wrangler configuration.

```json
{
  "durable_objects": {
    "bindings": [{ "name": "ROOM", "class_name": "RoomDO" }]
  },
  "exports": {
    "RoomDO": { "type": "durable-object", "storage": "sqlite" }
  }
}
```

- Existing Workers using the legacy `migrations` array must retain that history until an intentional migration. Choose one provisioning flow per Worker. Keep table changes separate from class provisioning.
- Confirm the deployed compatibility date and [WebSocket behavior](https://developers.cloudflare.com/workers/runtime-apis/websockets/). Test a two-client exchange, simultaneous rooms, second devices, malformed messages, slow clients, disposal and the final close.
- Run a local Worker fixture and confirm class exports and upgrade handling. A reconstruction test only exercises the application logic. Verify actual hibernation, wake behavior and billing on an authorized running deployment before making operational claims.
- For agent-backed workflows see [the Agents guide](cf-agents-do-pattern.md). Keep transport separate from durable domain state.
