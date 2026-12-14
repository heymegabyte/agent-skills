import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

const guide = (name) =>
  readFileSync(new URL('../05-architecture-and-stack/' + name + '.md', import.meta.url), 'utf8');
const jobs = guide('background-jobs-and-workflows');
const workflow = guide('cf-workflows-pattern');
async function example(doc, symbol) {
  const code = [...doc.matchAll(/```js\n([\s\S]*?)\n```/g)]
    .map((m) => m[1])
    .find((s) => s.includes('function ' + symbol + '('));
  assert.ok(code, 'Missing runnable ' + symbol);
  return import('data:text/javascript,' + encodeURIComponent(code));
}

test('the invoice trigger and handler agree and reuse one business operation on replay', async () => {
  const { invoiceFunction } = await example(jobs, 'invoiceFunction');
  const trigger = { name: 'billing/invoice.paid' };
  const actions = new Set();
  const invoice = { accountId: 'ac_1', invoiceId: 'in_1' };
  const fn = invoiceFunction(
    {
      createFunction(...args) {
        assert.equal(args.length, 2);
        assert.deepEqual(args[0].triggers, [trigger]);
        return args[1];
      },
    },
    trigger,
    async (id, key) => {
      assert.deepEqual(id, invoice);
      actions.add(key);
      if (first) {
        first = false;
        throw Error('lost confirmation');
      }
      return { state: 'recorded' };
    },
  );
  let first = true;
  const steps = [];
  const run = (data) =>
    fn({
      event: { data },
      step: {
        async run(id, work) {
          steps.push(id);
          return work();
        },
      },
    });
  await assert.rejects(run(invoice), /lost confirmation/);
  assert.equal((await run(invoice)).state, 'recorded');
  assert.deepEqual([...actions], ['paid:ac_1:in_1']);
  assert.deepEqual(steps, ['record-invoice', 'record-invoice']);
  await assert.rejects(run({ accountId: 'ac_1' }));
  assert.equal(steps.length, 2);
});

test('queue acknowledges only completed items and retries the failing message', async () => {
  const { consume } = await example(jobs, 'consume');
  const receipts = [];
  const messages = ['one', 'two', 'three'].map((id) => ({
    body: { id },
    ack() {
      receipts.push('ack ' + id);
    },
    retry() {
      receipts.push('retry ' + id);
    },
  }));
  await consume({ messages }, async ({ id }) => {
    if (id === 'two') throw Error('busy');
  });
  assert.deepEqual(receipts, ['ack one', 'retry two', 'ack three']);
});

test('approval resumes only the matching request and keeps the operation key on replay', async () => {
  const { approveExport, sendDecision } = await example(workflow, 'approveExport');
  let incoming;
  const binding = {
    async get(id) {
      assert.equal(id, 'export-1');
      return {
        async sendEvent(message) {
          incoming = message;
        },
      };
    },
  };
  const keys = [];
  const step = {
    async waitForEvent(name, options) {
      assert.equal(name, 'await-review');
      assert.equal(options.type, incoming.type);
      assert.equal(options.timeout, '24 hours');
      return incoming;
    },
    async do(name, config, work) {
      assert.equal(name, 'queue-export');
      assert.ok(config.retries.limit > 0);
      return work();
    },
  };
  const run = () =>
    approveExport('export-1', step, async (key) => {
      keys.push(key);
      return { state: 'queued' };
    });
  await sendDecision(binding, 'export-1', 'rejected');
  assert.equal((await run()).state, 'rejected');
  await sendDecision(binding, 'export-1', 'approved');
  incoming.payload.requestId = 'export-2';
  await assert.rejects(run());
  incoming.payload.requestId = 'export-1';
  incoming.payload.decision = 'other';
  await assert.rejects(run());
  await assert.rejects(sendDecision(binding, 'export-1', 'other'));
  assert.deepEqual(keys, []);
  await sendDecision(binding, 'export-1', 'approved');
  assert.equal((await run()).state, 'queued');
  await run();
  assert.deepEqual(keys, ['export-1', 'export-1']);
  step.waitForEvent = async () => {
    throw Error('expired');
  };
  await assert.rejects(run(), /expired/);
  assert.equal(keys.length, 2);
});

test('duplicate creation resolves the same instance and other errors propagate', async () => {
  const { startExport } = await example(workflow, 'startExport');
  let issue;
  const binding = {
    async create(options) {
      assert.deepEqual(options, { id: 'export-1', params: { requestId: 'export-1' } });
      if (issue) throw Error(issue);
      return { id: options.id };
    },
    async get(id) {
      return { id, existing: true };
    },
  };
  assert.equal((await startExport(binding, 'export-1')).id, 'export-1');
  issue = 'duplicate (instance.already_exists)';
  assert.ok((await startExport(binding, 'export-1')).existing);
  issue = 'unavailable';
  await assert.rejects(startExport(binding, 'export-1'), /unavailable/);
  await assert.rejects(startExport(binding, 'bad id'), /request/i);
});

test('the example binds its exported class and keeps schedules limited to monitoring', () => {
  const config = JSON.parse(workflow.split('```jsonc\n')[1].split('```')[0]);
  const [{ class_name, binding }] = config.workflows;
  assert.ok(workflow.includes('export class ' + class_name + ' extends WorkflowEntrypoint'));
  assert.ok(workflow.includes('env.' + binding));
  assert.equal(config.observability.traces.enabled, true);
  assert.match(workflow, /step\.sleep\('[^']+', '1 day'\)/);
  assert.match(jobs, /monitoring only/i);
  assert.match(jobs, /inngest\/hono/);
  assert.match(jobs, /@inngest\/test/);
  assert.doesNotMatch(
    jobs + workflow,
    /dailyCleanup|RESEND|resend\.emails|stripe\.charges|zero cost|inngest\/test` SDK|eventTypes: \[/,
  );
});

test('the export outbox gates new inserts and retains a unique receipt after revocation', async (t) => {
  const { enqueueApproved } = await example(workflow, 'enqueueApproved');
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec(workflow.split('```sql\n')[1].split('```')[0]);
  db.exec(`INSERT INTO export_requests VALUES
    ('valid','approved',unixepoch()+3600),
    ('expired','approved',unixepoch()-1),
    ('denied','rejected',unixepoch()+3600),
    ('disabled','cancelled',unixepoch()+3600),
    ('open','pending',unixepoch()+3600)`);
  const binding = {
    prepare(sql) {
      const stmt = db.prepare(sql);
      return {
        bind(...args) {
          return () => ({ results: stmt.all(...args) });
        },
      };
    },
    async batch(ops) {
      return ops.map((op) => op());
    },
  };
  for (const id of ['unknown', 'expired', 'denied', 'disabled', 'open']) {
    assert.equal((await enqueueApproved(binding, id)).state, 'ineligible');
  }
  for (let attempt = 0; attempt < 2; attempt++)
    assert.equal((await enqueueApproved(binding, 'valid')).state, 'queued');
  db.exec("UPDATE export_requests SET decision='cancelled' WHERE request_id='valid'");
  assert.equal((await enqueueApproved(binding, 'valid')).state, 'queued');
  assert.deepEqual(
    db
      .prepare('SELECT request_id FROM export_outbox')
      .all()
      .map((row) => row.request_id),
    ['valid'],
  );
});
