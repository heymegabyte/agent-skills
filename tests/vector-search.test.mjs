import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';

const doc = readFileSync('05-architecture-and-stack/cf-rag-vectorize-pattern.md', 'utf8');
const blocks = (lang) =>
  doc
    .split('```' + lang + '\n')
    .slice(1)
    .map((x) => x.split('```')[0]);
const source = blocks('js').join('\n');
const api = await import('data:text/javascript,' + encodeURIComponent(source));

function fixture(t) {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  assert.ok(blocks('sql')[0]);
  db.exec(blocks('sql')[0]);
  const calls = [];
  const env = {
    DATABASE: {
      prepare(sql) {
        const stmt = db.prepare(sql);
        return {
          bind: (...args) => ({
            run: () => stmt.run(...args),
            first: () => stmt.get(...args) ?? null,
            all: () => ({ results: stmt.all(...args).reverse() }),
          }),
        };
      },
    },
    AI: {
      run(model, input) {
        calls.push([model, input]);
        return { data: [Array(768).fill(0.1)] };
      },
    },
    VECTOR_INDEX: {
      upsert: (rows) => calls.push(rows[0].id),
      deleteByIds: (ids) => calls.push(ids),
      query: () => ({ matches: [] }),
    },
  };
  return { env, calls };
}

test('replay retains one immutable passage and retirement survives a failed delete', async (t) => {
  const { env, calls } = fixture(t);
  await api.stage(env, 'a', 'First');
  await api.stage(env, 'a', 'First');
  await assert.rejects(api.stage(env, 'a', 'Different'));
  await api.sync(env, 'a');
  assert.equal(calls[1], 'a');
  const remove = env.VECTOR_INDEX.deleteByIds;
  env.VECTOR_INDEX.deleteByIds = () => {
    throw Error('offline');
  };
  await api.retire(env, 'a');
  await assert.rejects(api.sync(env, 'a'), /offline/);
  await assert.rejects(api.stage(env, 'a', 'First'));
  env.VECTOR_INDEX.deleteByIds = remove;
  await api.sync(env, 'a');
  assert.deepEqual(calls.at(-1), ['a']);
});

test('rank survives unordered SQL rows, duplicate vectors, missing rows and a retired passage', async (t) => {
  const { env } = fixture(t);
  for (const id of ['a', 'b', 'c']) await api.stage(env, id, id.toUpperCase());
  await api.retire(env, 'b');
  assert.deepEqual(await api.search(env, 'query', 0.5), []);
  env.VECTOR_INDEX.query = () => ({
    matches: ['x', 'a', 'b', 'a', 'c'].map((id, i) => ({ id, score: (10 - i) / 10 })),
  });
  assert.deepEqual(await api.search(env, 'query', 0.5), [
    { id: 'a', text: 'A', score: 0.9 },
    { id: 'c', text: 'C', score: 0.6 },
  ]);
  assert.deepEqual(await api.search(env, 'query', 0.95), []);
});

test('invalid inputs and malformed embeddings stop before querying', async (t) => {
  const { env, calls } = fixture(t);
  for (const q of [' ', null, 'x'.repeat(513)]) await assert.rejects(api.search(env, q, 0.5));
  await assert.rejects(api.search(env, 'question', NaN));
  assert.equal(calls.length, 0);
  for (const values of [[], Array(768).fill(NaN), Array(768).fill(0)]) {
    env.AI.run = () => ({ data: [values] });
    await assert.rejects(api.search(env, 'question', 0.5), /embedding/);
  }
});

test('citations refer to the supplied documents or the answer is withheld', async () => {
  const hits = [{ id: 'a', text: 'First', score: 0.9 }];
  const answer = (i) => ({
    stop_reason: 'end_turn',
    content: [
      {
        type: 'text',
        text: 'One',
        citations: [{ type: 'char_location', document_index: i, cited_text: 'First' }],
      },
    ],
  });
  let requests = 0;
  const client = {
    messages: {
      create(req) {
        requests++;
        assert.equal(req.messages[0].content[0].source.data, 'First');
        return answer(0);
      },
    },
  };
  assert.equal(await api.answer(client, 'model', 'q', []), null);
  assert.equal(requests, 0);
  assert.deepEqual(await api.answer(client, 'model', 'q', hits), [{ text: 'One', sources: ['a'] }]);
  for (const response of [
    answer(1),
    { ...answer(0), stop_reason: 'max_tokens' },
    { content: [], stop_reason: 'end_turn' },
  ]) {
    client.messages.create = () => response;
    assert.equal(await api.answer(client, 'model', 'q', hits), null);
  }
});

test('the configured Workflow cleans up a passage retired during an upsert', async (t) => {
  const { env, calls } = fixture(t);
  await api.stage(env, 'a', 'One');
  env.VECTOR_INDEX.upsert = async () => api.retire(env, 'a');
  const className = JSON.parse(blocks('json')[0]).workflows[0].class_name;
  const workflow = blocks('javascript')[0]
    .replace(
      "import { WorkflowEntrypoint } from 'cloudflare:workers';",
      'class WorkflowEntrypoint {}',
    )
    .replace("'./search.js'", JSON.stringify('data:text/javascript,' + encodeURIComponent(source)));
  const mod = await import('data:text/javascript,' + encodeURIComponent(workflow));
  const instance = new mod[className]();
  instance.env = env;
  await instance.run({ payload: { id: 'a' } }, { do: async (name, action) => action() });
  assert.deepEqual(calls.at(-1), ['a']);
});
