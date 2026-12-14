import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const guide = readFileSync('05-architecture-and-stack/cf-websocket-do-pattern.md', 'utf8');
async function sample(index) {
  const code = guide.split('```js\n')[index]?.split('```')[0];
  assert.ok(code, 'missing room example');
  return import(
    'data:text/javascript,' +
      encodeURIComponent(
        code.replace(
          "import { DurableObject } from 'cloudflare:workers';",
          'class DurableObject {constructor(ctx){this.ctx=ctx;}}',
        ),
      )
  );
}

test('forward only the selected room and verified member to the matching handler', async () => {
  const { connectRoom } = await sample(1);
  const calls = [];
  const env = {
    ROOM: {
      getByName(name) {
        return {
          fetch(req) {
            calls.push([name, new URL(req.url).pathname, req.headers.get('x-member')]);
            return 'ok';
          },
        };
      },
    },
  };
  const req = new Request('https://example.org/ws/blue?userId=untrusted', {
    headers: { Upgrade: 'WebSocket' },
  });
  assert.equal((await connectRoom(req, env, null)).status, 403);
  assert.equal(
    (await connectRoom(new Request(req.url), env, { room: 'blue', member: 'm1' })).status,
    426,
  );
  assert.equal(await connectRoom(req, env, { room: 'blue', member: 'm1' }), 'ok');
  assert.deepEqual(calls, [['blue', '/connect', 'm1']]);
});

function peer(member) {
  let meta = { member, count: 0, since: Date.now() };
  return {
    messages: [],
    readyState: 1,
    deserializeAttachment: () => structuredClone(meta),
    serializeAttachment(value) {
      meta = structuredClone(value);
    },
    send(value) {
      this.messages.push(JSON.parse(value));
    },
    close(code) {
      this.code = code;
      this.readyState = 3;
    },
  };
}

test('rebuild presence from open connections and handle a second device leaving', async () => {
  const { RoomDO } = await sample(1);
  const sockets = [peer('a'), peer('a'), peer('b')];
  const ctx = { getWebSockets: () => sockets };
  const room = new RoomDO(ctx);
  assert.deepEqual(room.members(), ['a', 'b']);
  room.webSocketClose(sockets[0], 1000, '', true);
  assert.deepEqual(new RoomDO(ctx).members(), ['a', 'b']);
  room.webSocketClose(sockets[1], 1006, '', false);
  assert.deepEqual(sockets[2].messages.at(-1), { type: 'presence', members: ['b'] });
});

test('only relay valid messages and keep rate windows across object reconstruction', async (t) => {
  const warnings = t.mock.method(console, 'warn', () => {});
  const { RoomDO } = await sample(1);
  const sender = peer('a'),
    recipient = peer('b'),
    gone = peer('c');
  gone.send = () => {
    throw Error('left');
  };
  const ctx = { getWebSockets: () => [sender, gone, recipient] };
  const room = new RoomDO(ctx);
  for (const value of [
    '{',
    'null',
    '{}',
    JSON.stringify({ type: 'chat', text: ' '.repeat(10) }),
    JSON.stringify({ type: 'chat', text: '😀'.repeat(1025) }),
  ])
    room.webSocketMessage(sender, value);
  assert.deepEqual(recipient.messages, []);
  const data = JSON.stringify({ type: 'chat', text: 'hello', from: 'other' });
  room.webSocketMessage(sender, data);
  assert.deepEqual(recipient.messages, [{ type: 'chat', text: 'hello', from: 'a' }]);
  assert.deepEqual(warnings.mock.calls[0].arguments, ['Room send failures', 1]);
  gone.readyState = 3;
  for (let i = 0; i < 45; i++) new RoomDO(ctx).webSocketMessage(sender, data);
  assert.equal(sender.code, 1008);
  assert.equal(recipient.messages.length, 45);
});

test('reconnect only on transient closure and cancel pending retries on disposal', async () => {
  const { watchRoom } = await sample(2);
  for (const code of [1000, 1008, 4001, 4003, 1006]) {
    const timers = new Map(),
      sockets = [];
    const stop = watchRoom(
      () => {
        const socket = peer('a');
        sockets.push(socket);
        return socket;
      },
      () => {},
      {
        later(fn, ms) {
          timers.set(fn, ms);
          return fn;
        },
        clear(fn) {
          timers.delete(fn);
        },
        random: () => 0.5,
      },
    );
    sockets[0].onclose({ code });
    assert.equal(timers.size, code === 1006 ? 1 : 0);
    const stale = [...timers.keys()][0];
    stop();
    assert.equal(timers.size, 0);
    stale?.();
    assert.equal(sockets.length, 1);
  }
});

test('cap retries during repeated failures and ignore old connections', async () => {
  const { watchRoom } = await sample(2);
  const events = [],
    peers = [],
    tasks = [];
  const stop = watchRoom(
    () => {
      const socket = peer('a');
      peers.push(socket);
      return socket;
    },
    (event) => events.push(event),
    {
      later(fn, delay) {
        tasks.push({ fn, delay });
        return fn;
      },
      clear() {},
      random: () => 0.5,
    },
  );
  for (let i = 0; i < 8; i++) {
    peers.at(-1).onclose({ code: 1006 });
    const { fn, delay } = tasks.shift();
    assert.equal(delay, Math.min(30000, 500 * 2 ** i) / 2);
    fn();
  }
  peers[0].onmessage({ data: '{"type":"presence"}' });
  peers.at(-1).onclose({ code: 1013 });
  assert.deepEqual(events.at(-1), { type: 'stopped', code: 1013 });
  assert.equal(tasks.length, 0);
  stop();
});

test('bind the exported SQLite class and keep legacy configuration separate', () => {
  const config = JSON.parse(guide.split('```json\n')[1]?.split('```')[0] ?? 'null');
  assert.ok(config);
  assert.deepEqual(config.durable_objects.bindings, [{ name: 'ROOM', class_name: 'RoomDO' }]);
  assert.deepEqual(config.exports.RoomDO, { type: 'durable-object', storage: 'sqlite' });
  assert.ok(!Object.hasOwn(config, 'migrations'));
});
