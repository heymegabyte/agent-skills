import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { globSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { pathToFileURL } from 'node:url';

const root = resolve(import.meta.dirname, '..');
const providers = globSync('mcp-servers/*-hardened-mcp/mcp-server', { cwd: root }).sort();
const read = file => readFileSync(file, 'utf8');

function generate(t) {
  const work = mkdtempSync(join(tmpdir(), 'audit helper '));
  t.after(() => rmSync(work, { recursive: true, force: true }));
  const input = join(work, 'input.json');
  writeFileSync(input, JSON.stringify({
    openapi: '3.1.1', info: { title: 'Fixture', version: '1' },
    servers: [{ url: 'https://example.invalid/' }],
    paths: { '/item': { get: { responses: { 204: { description: 'Empty' } } } } },
  }));
  execFileSync(process.execPath, [join(root, 'bin/forge-skill-from-openapi.mjs'), input, join(work, 'out'),
    '--target=mcp-server', '--harden'], { cwd: work });
  return join(work, 'out/mcp-server');
}

function database(t, dir) {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  const schema = read(join(dir, 'migrations/0001_mcp_tool_calls.sql'));
  db.exec(schema);
  db.exec(schema);
  return { db, env: { AUDIT_DB: { prepare(sql) {
    const stmt = db.prepare(sql);
    return { bind: (...args) => ({ run: async () => stmt.run(...args) }) };
  } } } };
}

test('shipped providers match fresh helpers and the installed schema', t => {
  const dir = generate(t);
  assert.match(read(join(dir, 'README.md')), /inactive until you bind AUDIT_DB/);
  const files = JSON.parse(read(join(root, 'package.json'))).files;
  assert.ok(files.includes('reference/mcp-server-hardening.md'));
  assert.ok(files.includes('forge-templates/**'));
  assert.ok(providers.length >= 8);
  for (const provider of providers) {
    for (const file of ['src/audit-log.ts', 'src/scrub-pii.ts', 'migrations/0001_mcp_tool_calls.sql']) {
      assert.equal(read(join(root, provider, file)), read(join(dir, file)), provider + '/' + file);
    }
    const { db } = database(t, join(root, provider));
    assert.equal(db.prepare("PRAGMA index_list('mcp_tool_calls')").all().length, 3);
  }
});

async function compile(t, dir) {
  const out = mkdtempSync(join(tmpdir(), 'compiled-audit-'));
  t.after(() => rmSync(out, { recursive: true, force: true }));
  writeFileSync(join(out, 'package.json'), '{"type":"module"}');
  execFileSync('tsc', ['--target', 'es2022', '--module', 'esnext', '--strict', '--skipLibCheck',
    '--outDir', out, join(dir, 'src/audit-log.ts'), join(dir, 'src/scrub-pii.ts')], { cwd: out });
  return import(pathToFileURL(join(out, 'audit-log.js')));
}

test('shipped wrapper preserves both outcomes on unsupported values', async t => {
  const dir = join(root, providers[0]);
  const { withAuditLog } = await compile(t, dir);
  const { env } = database(t, dir);
  const original = new Error('original');
  const call = withAuditLog(async name => {
    if (name === 'bad') throw original;
    return 'ok';
  }, env, 'fixture', 'actor');
  assert.equal(await call('read', { count: 1n }), 'ok');
  await assert.rejects(call('bad', { count: 1n }), error => error === original);
});

test('the stored outcome distinguishes protocol errors and excludes private details', async t => {
  const dir = generate(t);
  const { withAuditLog } = await compile(t, dir);
  const { db, env } = database(t, dir);
  const failure = { isError: true, content: [{ type: 'text', text: 'private-detail' }] };
  const original = Object.defineProperty(new Error(), 'name', { get() { throw new Error('untrusted'); } });
  const call = withAuditLog(async name => {
    if (name === 'throw') throw original;
    return failure;
  }, env, 'fixture', 'actor');
  for (const value of ['private-one', 'private-two']) {
    assert.equal(await call('read', { nested: [{ clientSecret: value, accessToken: value, sessionId: value,
      'X-API-Key': value, user_email: value, phone: value, 'set-cookie': value }] }), failure);
  }
  const rows = db.prepare('SELECT * FROM mcp_tool_calls ORDER BY id').all();
  assert.deepEqual(rows.map(row => row.response_status), ['error', 'error']);
  assert.equal(rows[0].args_sha256, rows[1].args_sha256);
  assert.doesNotMatch(JSON.stringify(rows), /private-/);
  await assert.rejects(call('throw', {}), error => error === original);
  assert.equal(db.prepare('SELECT error_code FROM mcp_tool_calls ORDER BY id DESC').get().error_code, 'HandlerError');
});

test('audit delay and argument hooks do not take control of the handler', async t => {
  const dir = generate(t);
  const { withAuditLog } = await compile(t, dir);
  const { db, env } = database(t, dir);
  let calls = 0;
  let reads = 0;
  const args = { get email() { reads++; return 'secret'; }, toJSON() { reads++; return 'secret'; } };
  const call = withAuditLog(async () => ++calls, env, 'fixture', 'actor');
  assert.equal(await call('read', args), 1);
  assert.equal(reads, 0);
  assert.equal(db.prepare('SELECT count(*) AS n FROM mcp_tool_calls').get().n, 1);
  let receive;
  const started = new Promise(resolve => { receive = resolve; });
  env.AUDIT_DB.prepare = () => ({ bind: () => ({ run() {
    receive();
    return new Promise(() => {});
  } }) });
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const pending = call('read', {});
  await started;
  t.mock.timers.tick(2500);
  assert.equal(await pending, 2);
  assert.equal(calls, 2);
});

test('redaction bounds nested JSON and preserves the original input', async t => {
  const dir = generate(t);
  const module = await compile(t, dir);
  assert.equal(typeof module.logToolCall, 'function');
  const { db, env } = database(t, dir);
  const entry = { toolName: 'read', userId: 'actor', serverName: 'fixture', latencyMs: 0, status: 'error' };
  const original = Object.freeze({ public: 'safe', nested: Object.freeze({ password: 'private' }) });
  for (const scrubbedArgs of [original, { large: 'x'.repeat(100000) }, { large: 'y'.repeat(100000) }]) {
    await module.logToolCall(env, { ...entry, scrubbedArgs, errorCode: 'untrusted-detail' });
  }
  assert.equal(original.nested.password, 'private');
  const rows = db.prepare('SELECT * FROM mcp_tool_calls ORDER BY id').all();
  assert.equal(rows.length, 3);
  assert.equal(rows[1].args_sha256, rows[2].args_sha256);
  assert.notEqual(rows[0].args_sha256, rows[1].args_sha256);
  assert.doesNotMatch(JSON.stringify(rows), /private|untrusted-detail/);
});
