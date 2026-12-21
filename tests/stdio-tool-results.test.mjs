import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const runner = fileURLToPath(new URL('../mcp-servers/paperclip-mcp-stdio-runner.mjs', import.meta.url));
const id = '51ee0931-976c-40a1-9720-1cc579dbcde7';
const commentId = '90fcda32-df36-4a54-b40b-6ec75f5c859b';
const identifier = 'OPS-21';
const status = 'done';
const body = "reviewer's note\nSecond line — ✓";
const receipt = { id, identifier, status, commentId };

function invoke(t, name, args, stdout, exit = 0) {
  const home = mkdtempSync(join(tmpdir(), 'paperclip-sql-'));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const calls = join(home, 'calls');
  writeFileSync(join(home, 'docker'), `#!${process.execPath}
const fs = require('node:fs');
fs.appendFileSync(process.env.HOME + '/calls', JSON.stringify({argv:process.argv.slice(2),sql:fs.readFileSync(0,'utf8')})+'\\n');
process.stdout.write(${JSON.stringify(stdout)});
process.exitCode = ${exit};
`, { mode: 0o700 });
  const params = { name: 'paperclip_' + name, arguments: args, _meta: {
    'io.modelcontextprotocol/protocolVersion': '2026-07-28',
    'io.modelcontextprotocol/clientCapabilities': {},
  } };
  const child = spawnSync(process.execPath, [runner, 'paperclip-control-plane-mcp'], {
    input: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params }) + '\n',
    env: { HOME: home, PATH: home }, encoding: 'utf8', timeout: 5000,
  });
  assert.ifError(child.error);
  assert.equal(child.status, 0, child.stderr);
  const result = JSON.parse(child.stdout);
  assert.equal(result.id, 1);
  return { reply: result.result, error: result.error,
    calls: existsSync(calls) ? readFileSync(calls, 'utf8').trim().split('\n').map(line => JSON.parse(line)) : [] };
}

test('command tags, absent rows and unrelated receipts cannot confirm a mutation', t => {
  for (const output of ['UPDATE 0', '', 'INSERT 0 0', 'null', JSON.stringify({ ...receipt, identifier: 'OPS-22' }),
    JSON.stringify({ ...receipt, status: 'todo' }), JSON.stringify({ ...receipt, commentId: null })]) {
    const { reply, calls } = invoke(t, 'update_issue_status', { identifier, status, comment: body }, output);
    assert.equal(reply.isError, true);
    assert.equal(calls.length, 1);
  }
});

test('status and comment use a single statement with validated returned identities', t => {
  const { reply, calls } = invoke(t, 'update_issue_status', { identifier, status, comment: body }, JSON.stringify(receipt));
  assert.equal(calls.length, 1);
  const [{ argv, sql }] = calls;
  assert.ok(argv.includes('-X') && argv.includes('ON_ERROR_STOP=1'));
  assert.ok(!JSON.stringify(argv).includes('reviewer'));
  assert.match(sql, /UPDATE issues/i);
  assert.match(sql, /INSERT INTO issue_comments/i);
  assert.ok(!sql.includes('reviewer'));
  assert.ok(sql.includes(Buffer.from(body).toString('hex')));
  const result = JSON.parse(reply.content[0].text);
  assert.equal(result.ok, true);
  assert.equal(result.commentId, commentId);
  assert.equal(result.updated, [id, identifier, status].join('|'));
});

test('standalone comments require the selected issue and a real comment ID', t => {
  for (const out of ['INSERT 0 0', JSON.stringify({ ...receipt, id: commentId }), JSON.stringify({ ...receipt, commentId: 'invalid' })]) {
    assert.equal(invoke(t, 'post_comment', { identifier: id, body }, out).reply.isError, true);
  }
  const { reply } = invoke(t, 'post_comment', { identifier: id, body }, JSON.stringify(receipt));
  assert.equal(JSON.parse(reply.content[0].text).commentId, commentId);
  assert.equal(invoke(t, 'post_comment', { identifier, body }, JSON.stringify(receipt), 3).reply.isError, true);
});

test('empty lists are explicit and reads must match the requested issue', t => {
  for (const out of ['', 'not json', '[null]']) assert.equal(invoke(t, 'list_issues', {}, out).reply.isError, true);
  assert.deepEqual(JSON.parse(invoke(t, 'list_issues', {}, '[]').reply.content[0].text), []);
  for (const out of ['', 'null', JSON.stringify({ ...receipt, identifier: 'OPS-22', comments: [] })]) {
    assert.equal(invoke(t, 'get_issue', { identifier }, out).reply.isError, true);
  }
});

test('invalid scope and blank comments never invoke the database', t => {
  for (const [name, args] of [['list_issues', { limit: 1.5 }], ['list_issues', { status: 'to do' }],
    ['post_comment', { identifier, body: ' ' }], ['get_issue', { identifier: ' ' }],
    ['update_issue_status', { identifier, status, comment: 'a\0b' }]]) {
    const { calls, reply, error } = invoke(t, name, args, '');
    assert.ok(error || reply.isError);
    assert.deepEqual(calls, []);
  }
});
