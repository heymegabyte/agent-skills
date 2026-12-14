import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';

const guide = readFileSync('06-build-and-slice-loop/contact-forms-and-endpoints.md', 'utf8');
const blocks = (language) =>
  [...guide.matchAll(/^```(\w+)\n([\s\S]*?)^```/gm)]
    .filter((match) => match[1] === language)
    .map((match) => match[2]);

test('replay acknowledges the same draft once and preserves mail state', (t) => {
  const [schema, insert] = blocks('sql');
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec(schema);
  const save = db.prepare(insert);
  const draft = [crypto.randomUUID(), 'Jane', 'j@example.org', '<b>text</b>'];
  assert.equal(save.get(...draft).id, draft[0]);
  db.exec("UPDATE contact SET notice = 'sent'");
  assert.equal(save.get(...draft).id, draft[0]);
  for (const index of [1, 2, 3]) {
    assert.equal(save.get(...draft.with(index, 'changed')), undefined);
  }
  assert.deepEqual(
    db.prepare('SELECT * FROM contact').all().map((row) => Object.values(row).slice(0, 5)),
    [[...draft, 'sent']],
  );
});

test('verify the server response and challenge context', async () => {
  const { verify } = await import('data:text/javascript,' + encodeURIComponent(blocks('javascript')[0]));
  const valid = { success: true, hostname: 'example.org', action: 'contact' };
  for (const [patch, expected] of [
    [{}, true],
    [{ success: 'true' }, false],
    [{ hostname: 'other.example.org' }, false],
    [{ action: 'subscribe' }, false],
  ]) {
    const post = async (url, options) => {
      assert.equal(url, 'https://challenges.cloudflare.com/turnstile/v0/siteverify');
      assert.equal(options.method, 'POST');
      assert.equal(options.body.get('response'), 'token');
      assert.equal(options.body.get('secret'), 'fixture');
      return Response.json({ ...valid, ...patch });
    };
    assert.equal(await verify('token', 'fixture', 'example.org', post), expected);
  }
  await assert.rejects(verify('token', 'fixture', 'example.org', async () => Response.error()));
});

test('only the matching receipt clears the draft and duplicate clicks stay local', async () => {
  const { submission } = await import('data:text/javascript,' + encodeURIComponent(blocks('javascript')[1]));
  const send = submission();
  const draft = { name: 'Jane', email: 'j@example.org', message: 'Hi' };
  const ids = [];
  const post = (reply) => async (url, options) => {
    assert.equal(url, '/api/contact');
    const { id, token } = JSON.parse(options.body);
    ids.push(id);
    return reply(id, token);
  };
  for (const reply of [
    () => { throw new Error('offline'); },
    () => new Response('HTML'),
    () => Response.json({ id: 'wrong' }),
    (id) => Response.json({ id }, { status: 429 }),
  ]) {
    assert.equal(await send(draft, 'old', post(reply)), 'retry');
  }
  const accepted = send(draft, 'fresh', post((id, token) => Response.json({ id: token === 'fresh' ? id : null })));
  assert.equal(await send(draft, 'fresh', post(() => Response.error())), 'busy');
  assert.equal(await accepted, 'received');
  assert.equal(ids.length, 5);
  assert.equal(new Set(ids).size, 1);
  await send(draft, 'again', post(() => Response.error()));
  await send({ ...draft, message: 'changed' }, 'again', post(() => Response.error()));
  assert.equal(new Set(ids).size, 3);
});
