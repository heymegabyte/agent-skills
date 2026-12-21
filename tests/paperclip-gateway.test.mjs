import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('../bin/paperclip-mcp.ts', import.meta.url));

function fixture(t) {
  const home = mkdtempSync(join(tmpdir(), 'gateway # '));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const dist = join(home, 'mcp-servers/skills-gateway-mcp/mcp-server/dist');
  const mock = join(home, 'fetch.mjs');
  const log = join(home, 'calls');
  writeFileSync(
    mock,
    `
    import {appendFileSync} from 'node:fs';
    const replies = JSON.parse(process.env.REPLIES);
    globalThis.fetch = async (url, init) => {
      const request = JSON.parse(init.body);
      appendFileSync('calls', init.body + '\\n');
      const reply = replies.shift();
      if (!reply) throw Error('Unexpected fetch');
      const envelope = JSON.stringify({jsonrpc:'2.0',id:request.id,...reply.body});
      if (reply.stream==='cr') return new Response('data:'+envelope+'\\r\\r',{headers:{'content-type':'text/event-stream'}});
      return reply.stream
        ? new Response(': ping\\r\\n\\r\\ndata: {"jsonrpc":"2.0","method":"notifications/message"}\\r\\n\\r\\ndata: '+envelope+'\\r\\n\\r\\n', {headers:{'Content-Type':'text/event-stream; charset=utf-8'}})
        : new Response(envelope, {status:reply.status,headers:{'Content-Type':'application/json'}});
    };
  `,
  );
  const run = (args, replies = []) =>
    spawnSync(process.execPath, ['--import', './fetch.mjs', cli, ...args], {
      cwd: home,
      encoding: 'utf8',
      timeout: 5000,
      env: {
        HOME: home,
        PATH: process.env.PATH,
        SKILLS_GATEWAY_ROOT: home,
        PAPERCLIP_MCP_GATEWAY_URL: 'https://fixture.invalid/mcp',
        PAPERCLIP_MCP_GATEWAY_TOKEN: 'fixture',
        REPLIES: JSON.stringify(replies),
      },
    });
  function build() {
    mkdirSync(dist, { recursive: true });
    writeFileSync(join(dist, 'package.json'), '{"type":"module"}');
    writeFileSync(
      join(dist, 'index.js'),
      `
      export const loadIndex=()=>({entries:[]});
      export class GatewayView { names = new Map([['guide.md',[
        {path:'wrong.md',kind:'rule',name:'collision'},
        {path:'guide.md',kind:'skill',name:'chosen'},
      ]]]); }
      export const routeTask=(_,opts)=>JSON.stringify(opts);
      export const formatMcpServerRoutes=q=>q;
    `,
    );
    writeFileSync(join(dist, 'index-builder.js'), 'export const stripFrontmatter=()=> "Visible";');
    writeFileSync(join(dist, 'search.js'), 'export const searchEntries=()=>[];');
    writeFileSync(join(dist, 'format.js'), 'export const findRuleForMeasure=(_,__,q)=>q;');
    writeFileSync(join(home, 'guide.md'), '---\r\nname: metadata\r\n---\r\nVisible');
    writeFileSync(join(home, 'wrong.md'), 'Unrelated');
  }
  return {
    run,
    build,
    calls: () =>
      existsSync(log) ? readFileSync(log, 'utf8').trim().split('\n').map(JSON.parse) : [],
  };
}

test('gateway pagination works without a compiled checkout', (t) => {
  const { run, calls } = fixture(t);
  const result = run(
    ['list-tools', 'last'],
    [
      { body: { result: { tools: [{ name: 'first' }], nextCursor: 'page-2' } } },
      { body: { result: { tools: [{ name: 'last' }] } } },
    ],
  );
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Matched 1 of 2/);
  assert.deepEqual(
    calls().map((r) => r.params),
    [{}, { cursor: 'page-2' }],
  );
});

test('streamed results ignore notifications and report tool failure', (t) => {
  const { run } = fixture(t);
  const result = run(
    ['call', 'demo'],
    [{ stream: true, body: { result: { isError: true, content: [] } } }],
  );
  assert.equal(result.status, 1);
  assert.equal(JSON.parse(result.stdout).isError, true);
  const success = run(['call', 'demo'], [{ stream: 'cr', body: { result: { content: [] } } }]);
  assert.equal(success.status, 0, success.stderr);
});

test('transport errors do not trigger renamed retries', (t) => {
  const { run, calls } = fixture(t);
  const result = run(
    ['call', 'demo:run_task'],
    [{ status: 502, body: { detail: 'private diagnostic' } }],
  );
  assert.equal(result.status, 1);
  assert.deepEqual(
    calls().map((r) => r.params.name),
    ['demo:run_task'],
  );
  assert.doesNotMatch(result.stderr, /private diagnostic/);
});

test('reject malformed RPC results and cyclic pagination', (t) => {
  const { run, calls } = fixture(t);
  for (const body of [
    { id: 77, result: {} },
    { result: null },
    { result: {}, error: { code: -32602 } },
    { result: { isError: 'false' } },
    { result: { content: null } },
  ]) {
    assert.equal(run(['call', 'demo'], [{ body }]).status, 1);
  }
  const page = { body: { result: { tools: [], nextCursor: 'a' } } };
  assert.equal(run(['list-tools'], [page, page]).status, 1);
  assert.equal(calls().length, 7);
});

test('reject non-object tool arguments before sending', (t) => {
  const { run, calls } = fixture(t);
  for (const json of ['null', '[]', 'false', '{"bad":'])
    assert.equal(run(['call', 'demo', json]).status, 1);
  assert.deepEqual(calls(), []);
});

test('compiled ESM discovery handles URL punctuation and prioritizes exact paths', (t) => {
  const { run, build } = fixture(t);
  build();
  const result = run(['load', 'guide.md']);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /chosen.*skill/s);
  assert.match(result.stdout, /Visible/);
  assert.doesNotMatch(result.stdout, /metadata/);
  const route = run(['route-task', 'demo', '--repo=site', '--role', 'writer']);
  assert.deepEqual(JSON.parse(route.stdout), {
    prompt: 'demo',
    agent_role: 'writer',
    repo_name: 'site',
  });
  assert.equal(run(['find-rule', 'topic']).stdout, 'topic\n');
  assert.equal(run(['route-mcp', 'catalog']).stdout, 'catalog\n');
});

test('reject invalid options and honor the literal argument separator', (t) => {
  const { run, build } = fixture(t);
  build();
  for (const args of [
    ['--max', 'NaN'],
    ['--max=26'],
    ['--max', '1.5'],
    ['--kind', 'unknown'],
    ['--typo'],
    ['--max=2', '--max=3'],
  ]) {
    const result = run(['search', 'demo', ...args]);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /option|--max|--kind/i);
  }
  assert.equal(run(['search', '--', '--topic']).status, 0);
});
