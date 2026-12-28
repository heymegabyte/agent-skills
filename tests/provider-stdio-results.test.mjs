import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../mcp-servers/paperclip-mcp-stdio-runner.mjs', import.meta.url));
const page = '12345678-1234-4123-8123-123456789abc';
const parent = 'cccccccc-1234-4123-8123-123456789abc';
function fixture(t, service, remote = false) {
  const root = mkdtempSync(join(tmpdir(), 'provider fixture '));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const kb = join(root, '.openclaw/workspace/notion-kb');
  const mock = join(root, 'transport.mjs');
  writeFileSync(mock, `
    import { appendFileSync } from 'node:fs';
    const responses = JSON.parse(process.env.REPLIES);
    globalThis.fetch = async (url, init) => {
      appendFileSync('requests', JSON.stringify({url:String(url), method:init.method || 'GET',
        body:init.body && JSON.parse(init.body), version:init.headers['Notion-Version']}) + '\\n');
      const response = responses.shift();
      if (!response) throw Error('unexpected request');
      return Response.json(response.data, {status:response.status || 200, headers:response.headers});
    };
  `);
  function call(tool, args = {}, replies = []) {
    writeFileSync(join(root, 'requests'), '');
    const request = { jsonrpc: '2.0', id: 1, method: 'tools/call', params: {
      name: service + '_' + tool, arguments: args, _meta: {
        'io.modelcontextprotocol/protocolVersion': '2026-07-28', 'io.modelcontextprotocol/clientCapabilities': {},
      },
    } };
    const child = spawnSync(process.execPath, ['--import', mock, script, service + '-mcp'], {
      cwd: root, input: JSON.stringify(request) + '\n', timeout: 5000, encoding: 'utf8',
      env: { HOME: root, PATH: root, REPLIES: JSON.stringify(replies), ...(remote ? { NOTION_API_KEY: 'fixture' } : {}) },
    });
    assert.ifError(child.error);
    assert.equal(child.status, 0, child.stderr);
    assert.doesNotMatch(child.stdout + child.stderr, /untrusted body/);
    const { result } = JSON.parse(child.stdout);
    assert.ok(result, child.stdout);
    const requests = readFileSync(join(root, 'requests'), 'utf8').trim().split('\n').filter(Boolean).map(s => JSON.parse(s));
    return { result, requests, value: () => JSON.parse(result.content[0].text) };
  }
  return { call, kb };
}

test('provider errors stay errors without echoing arbitrary bodies', t => {
  for (const [name, tool, args] of [['sentry', 'list_organizations', {}], ['notion', 'search', { query: 'foo' }]]) {
    const { call } = fixture(t, name, true);
    for (const status of [403, 429, 500, 200]) {
      const reply = call(tool, args, [{ status, data: { object: 'error', message: 'untrusted body' } }]);
      assert.equal(reply.result.isError, true);
    }
  }
});

test('Sentry updates require organization scope and confirm both fields', t => {
  const { call } = fixture(t, 'sentry');
  const args = { organization_slug: 'example', issue_id: '42', status: 'resolved' };
  const ok = call('resolve_issue', args, [{ data: { id: '42', status: 'resolved' } }]);
  assert.equal(ok.requests[0].url, 'https://sentry.io/api/0/organizations/example/issues/42/');
  assert.equal(ok.requests[0].method, 'PUT');
  assert.equal(ok.value().status, 'resolved');
  for (const data of [{ id: '43', status: 'resolved' }, { id: '42', status: 'ignored' }]) {
    assert.equal(call('resolve_issue', args, [{ data }]).result.isError, true);
  }
  assert.equal(call('get_issue', { issue_id: '42' }).requests.length, 0);
});

test('Sentry lists keep result arrays and expose continuation only when available', t => {
  const { call } = fixture(t, 'sentry');
  const args = { organization_slug: 'acme', cursor: 'prev:0', query: 'is:unresolved' };
  for (const available of [true, false]) {
    const link = '<https://sentry.io/api/0/organizations/acme/issues/?cursor=next%3A1>; rel="next"; results="' +
      available + '"; cursor="next:1"';
    const result = call('list_issues', args, [{ data: [{id:'42'}], headers: { link } }]);
    assert.equal(new URL(result.requests[0].url).searchParams.get('cursor'), args.cursor);
    assert.deepEqual(result.value(), [{id:'42'}]);
    assert.equal(result.result._meta?.nextCursor, available ? 'next:1' : undefined);
  }
});

test('Sentry local receipts have real trace IDs and no invented release', t => {
  const { call } = fixture(t, 'sentry');
  const event = call('capture_envelope_v7', { message: 'fixture' }).value();
  assert.equal(event.delivered, false);
  assert.match(event.envelopeSpooled.traceId, /^(?!0{32})[0-9a-f]{32}$/);
  assert.equal(call('capture_envelope_v7', { message: 'fixture', traceId: '0'.repeat(32) }).result.isError, true);
  const preview = call('capture_cron_checkin', { monitorSlug: 'build', status: 'ok' }).value();
  assert.equal(preview.delivered, false);
  assert.equal(preview.checkIn.release, undefined);
  assert.equal(preview.checkIn.environment, undefined);
});

test('local search identifiers round trip including same-stem JSON documents', t => {
  const { call, kb } = fixture(t, 'notion');
  assert.deepEqual(call('search', { query: '' }).value().results, []);
  assert.equal(existsSync(kb), false);
  mkdirSync(kb, {recursive:true});
  for (const file of ['Read me.md', 'Read me.json']) writeFileSync(join(kb, file), file);
  const hits = call('search', { query: 'read' }).value().results;
  assert.equal(hits.length, 2);
  for (const hit of hits) assert.equal(call('get_page', { page_id: hit.page_id }).result.content[0].text, hit.file);
});

test('local creation never overwrites a page or silently discards a parent', t => {
  const { call, kb } = fixture(t, 'notion');
  const first = call('create_page', { title: 'Notes', content: 'keep' }).value();
  assert.equal(first.destination, 'local');
  assert.equal(call('create_page', { title: 'Notes', content: 'changed' }).result.isError, true);
  assert.equal(call('create_page', { title: 'Nested', parent_id: parent }).result.isError, true);
  assert.equal(readFileSync(join(kb, 'notes.md'), 'utf8'), '# Notes\n\nkeep\n');
});

test('Notion retrieval confirms identity and preserves Markdown truncation evidence', t => {
  const { call } = fixture(t, 'notion', true);
  const data = { object: 'page', id: page, properties: {} };
  const body = { object: 'page_markdown', id: page, markdown: 'body', truncated: true, unknown_block_ids: ['block'] };
  const result = call('get_page', { page_id: page }, [{ data }, { data:body }]);
  assert.equal(result.requests.length, 2);
  assert.equal(result.requests[1].url, 'https://api.notion.com/v1/pages/' + page + '/markdown');
  assert.equal(result.value().markdown, 'body');
  assert.equal(result.value().truncated, true);
  assert.deepEqual(result.value().unknown_block_ids, ['block']);
  assert.equal(call('get_page', { page_id: page }, [{ data }, { data: { ...body, id:parent } }]).result.isError, true);
});

test('remote creation is explicit and validates the returned parent', t => {
  const { call, kb } = fixture(t, 'notion', true);
  const args = { title:'Notes', content:'test', parent_id:parent, destination:'notion' };
  const data = { object:'page', id:page, parent:{ type:'page_id', page_id:parent } };
  const result = call('create_page', args, [{ data }]);
  assert.equal(result.requests.length, 1);
  assert.equal(result.requests[0].version, '2026-12-01');
  assert.equal(result.requests[0].body.parent.page_id, parent);
  assert.equal(result.requests[0].body.markdown, 'test');
  assert.equal(result.value().page_id, page);
  assert.equal(call('create_page', args, [{ data:{ ...data, parent:{ page_id:page } } }]).result.isError, true);
  assert.equal(existsSync(kb), false);
});

test('Sentry selects scoped list routes and preserves project query text', t => {
  const { call } = fixture(t, 'sentry');
  for (const [tool, path, extra] of [
    ['list_projects', '/organizations/org/projects/', {}],
    ['list_releases', '/organizations/org/releases/', {}],
    ['list_issue_events', '/organizations/org/issues/42/events/', { issue_id: '42' }],
    ['list_issues', '/projects/org/docs/issues/', { project_slug: 'docs', query: 'a & b' }],
  ]) {
    const reply = call(tool, { organization_slug: 'org', ...extra }, [{ data: [] }]);
    assert.deepEqual(reply.value(), []);
    const url = new URL(reply.requests[0].url);
    assert.equal(url.pathname, '/api/0' + path);
    if (extra.query) assert.equal(url.searchParams.get('query'), extra.query);
  }
});

test('Notion search preserves the continuation and rejects missing cursors', t => {
  const { call, kb } = fixture(t, 'notion', true);
  const args = { query: 'design', start_cursor: 'abc+xyz' };
  const data = { object: 'list', results: [], has_more: true, next_cursor: 'def' };
  const reply = call('search', args, [{ data }]);
  assert.deepEqual(reply.requests[0].body, args);
  assert.deepEqual(reply.value(), data);
  assert.equal(call('search', args, [{ data: { ...data, next_cursor: null } }]).result.isError, true);
  assert.equal(call('search', { query: '', destination: 'local' }).requests.length, 0);
  assert.equal(existsSync(kb), false);
});

test('a configured Notion workspace cannot turn local creation into a remote write', t => {
  const { call } = fixture(t, 'notion', true);
  const local = call('create_page', { title: '日本語' });
  assert.equal(local.requests.length, 0);
  assert.equal(local.value().destination, 'local');
  const read = call('get_page', { destination: 'local', page_id: local.value().page_id });
  assert.match(read.result.content[0].text, /日本語/);
  assert.equal(call('create_page', { destination: 'notion', title: 'No parent' }).requests.length, 0);
});
