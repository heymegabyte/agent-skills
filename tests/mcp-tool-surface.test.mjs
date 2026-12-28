import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, existsSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { inspectServer } from '../bin/lib/mcp-tool-surface.mjs';

const repo = resolve(import.meta.dirname, '..');
const cli = join(repo, 'bin/validate-mcp-tools.mjs');
function inspect(...args) {
  const res = spawnSync(process.execPath, [cli, '--ci', ...args], { encoding: 'utf8', timeout: 30000 });
  const rows = res.stdout.trim().split('\n').filter(Boolean).map(row => JSON.parse(row));
  return { code: res.status, log: res.stderr, results: rows.filter(r => r.event === 'server-result'), summary: rows.at(-1) };
}

const source = `
const ReadInputSchema = z.object({name: z.string()}).strict();
server.setRequestHandler(ListToolsRequestSchema, async () => ({tools: [
  {name: 'read', description: 'Read a record', inputSchema: {type:'object', properties: {name:{type:'string'}}, required:['name']}}
]}));
server.setRequestHandler(CallToolRequestSchema, async request => {
  if (request.params.name === 'read') { return ReadInputSchema.parse(request.params.arguments); }
  if (false /* pruned */ &&
    request.params.name === 'hidden') { return {}; }
  if (false) { if (request.params.name === 'other') return {}; }
  switch (result.kind) {case 'text': return {};}
});
throw new Error('must never execute a server module');
`;

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'mcp catalog '));
  const dir = join(root, 'mcp-servers/demo-mcp');
  mkdirSync(join(dir, 'mcp-server/src'), { recursive: true });
  t.after(() => rmSync(root, { recursive: true, force: true }));
  return (src, policy) => {
    if (src) writeFileSync(join(dir, 'mcp-server/src/index.ts'), src);
    if (policy) writeFileSync(join(dir, '.mcp-prune-rules.json'), JSON.stringify(policy));
    return inspect('--root=' + root);
  };
}

test('counts both delegated catalogs instead of accepting zero checked tools', () => {
  for (const [server, count] of [['skills-gateway', 3], ['projectsites', 34]]) {
    const report = inspect('--server=' + server);
    assert.equal(report.code, 0, report.log);
    assert.equal(report.results[0].tools, count);
  }
});

test('ignores nested names, unrelated switches and disabled branches', t => {
  const r = fixture(t)(source);
  assert.equal(r.code, 0, JSON.stringify(r.results));
  assert.equal(r.summary.tools, 1);
});

test('missing source, syntax errors and unknown options fail', t => {
  const run = fixture(t);
  assert.equal(run(null).code, 1);
  assert.equal(run('const = ;').code, 1);
  assert.equal(inspect('--serer=demo').code, 2);
});

test('detects catalog and validation mutations', t => {
  const run = fixture(t);
  for (const [before, after, kind] of [
    ["name: 'read'", "name: 'read', name: 'second'", 'duplicate-key'],
    ["name:{type:'string'}", "name:{type:'integer'}", 'schema-type'],
    ["name:{type:'string'}", "name:{type:'string',enum:['yes']}", 'schema-enum'],
    ['Read a record', ' ', 'missing-description'],
    ["required:['name']", "required:['typo']", 'invalid-required'],
    ['.strict()', '.passthrough()', 'schema-passthrough'],
    ['return ReadInputSchema.parse(request.params.arguments);', 'throw new Error("not implemented");', 'stub-handler'],
    ["if (request.params.name", "if (false && request.params.name", 'unhandled-tool'],
    ['if (false /* pruned */ &&', 'if (', 'orphaned-handler'],
  ]) {
    const r = run(source.replace(before, after));
    assert.equal(r.code, 1, kind);
    assert.ok(r.results[0].violations.some(v => v.kind === kind), JSON.stringify(r.results));
  }
  assert.equal(run(source, { allowlist: ['absent'] }).code, 1);
  assert.equal(run(source, { keep: ['^read$'] }).code, 0);
});

test('forge resolves component enums and preserves wire keys in both variants', t => {
  const root = mkdtempSync(join(tmpdir(), 'forge catalog '));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const file = join(root, 'api.json');
  const ref = { $ref: '#/components/schemas/Order' };
  const operation = {
    operationId: '1.demo', summary: 'Read order',
    parameters: [{ name: 'sort-order', in: 'query', schema: ref }],
    requestBody: { $ref: '#/components/requestBodies/Options' }, responses: {},
  };
  writeFileSync(file, JSON.stringify({
    openapi: '3.0.3', info: { title: 'Demo', version: '1' }, servers: [{ url: 'https://example.invalid' }],
    paths: { '/orders': { post: operation }, '/events': { post: { ...operation, operationId: 'events',
      requestBody: { content: { 'application/json': { schema: { $ref: '#/components/schemas/Event' } } } } } } },
    components: {
      schemas: { Order: { type: 'string', enum: ['ASC', 'DESC'] }, Event: { type: 'object' } },
      requestBodies: { Options: { content: { 'application/json': { schema: {
        type: 'object', properties: { 'wire-key': { type: 'array', items: ref } },
      } } } } },
    },
  }));
  for (const hard of [false, true]) {
    const name = hard ? 'demo-hardened-mcp' : 'demo-mcp';
    const dir = join(root, 'mcp-servers', name);
    const result = spawnSync(process.execPath, [join(repo, 'bin/forge-skill-from-openapi.mjs'), file, dir,
      '--name', name, '--target', 'mcp-server', '--transport', 'stdio', ...(hard ? ['--harden'] : [])], { encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
    const src = readFileSync(join(dir, 'mcp-server/src/index.ts'), 'utf8');
    assert.match(src, /z\.array\(z\.enum\(\["ASC","DESC"\]\)\)/);
    assert.match(src, /"body":/);
    assert.match(src, /input\["sort-order"\]/);
  }
  const report = inspect('--root', root);
  assert.equal(report.code, 0, JSON.stringify(report.results));
  assert.equal(report.summary.tools, 4);
  const generate = (...flags) => spawnSync(process.execPath, [join(repo, 'bin/gen-mcp-registry.mjs'), '--root', root, '--guides', ...flags], { encoding: 'utf8' });
  assert.equal(generate('--check').status, 1);
  const built = generate();
  assert.equal(built.status, 0, built.stderr);
  assert.match(generate().stdout, /0 files updated/);
  assert.equal(generate('--check').status, 0);
  const md = join(root, 'mcp-servers/demo-mcp/mcp-server/README.md');
  writeFileSync(md, 'Hand written');
  assert.equal(generate().status, 1);
  assert.equal(readFileSync(md, 'utf8'), 'Hand written');
});

test('policies reject ambiguous selectors, counts, category drift and non-files', t => {
  const dir = mkdtempSync(join(tmpdir(), 'policy '));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  mkdirSync(join(dir, 'mcp-server/src'), { recursive: true });
  writeFileSync(join(dir, 'mcp-server/src/index.ts'), source);
  const file = join(dir, '.mcp-prune-rules.json');
  const valid = { allowlist: ['read'], after_count: 1, categories: { records: ['read'] } };
  const check = () => inspectServer(dir).violations.map(v => v.kind);
  assert.deepEqual(check(), []);
  writeFileSync(file, JSON.stringify(valid));
  assert.deepEqual(check(), []);
  const missed = [];
  for (const invalid of [
    { keep: ['^other$'] }, { strategy: 'unknown' }, { after_count: null },
    { after_count: 2, pruned_tool_count: 1 }, { before_count: 0 }, { before_count: 5, original_tool_count: 7 }, { original_tool_count: 1.5 },
    { categories: null }, { categories: {} }, { categories: [['read']] },
    { categories: { records: 'read' } }, { categories: { ' ': ['read'] } },
    { categories: { records: ['read'], other: [] } }, { categories: { records: ['other'] } },
    { categories: { records: ['read', 'read'] } }, { categories: { records: ['read'], other: ['read'] } },
    { categories: { records: [['read']] } },
  ]) {
    writeFileSync(file, JSON.stringify({ ...valid, ...invalid }));
    if (!check().includes('policy-drift')) missed.push(invalid);
  }
  for (const raw of [
    '{"keep":[["^read$"]]}', '{"keep":["^read$"],"allowlist":null}',
    '{"allowlist":["other"],"allowlist":["read"]}',
    String.raw`{"allowlist":["read"],"categories":{"records":[],"rec\u006frds":["read"]}}`,
    '{"allowlist":["read"],}', 'null',
  ]) {
    writeFileSync(file, raw);
    if (!check().includes('policy-drift')) missed.push(raw);
  }
  writeFileSync(file, Buffer.concat([Buffer.from('{"allowlist":["read"],"description":"'), Buffer.from([255]), Buffer.from('"}')]));
  if (!check().includes('policy-drift')) missed.push('invalid UTF-8');
  rmSync(file);
  const target = join(dir, 'target');
  symlinkSync(target, file);
  if (!check().includes('policy-drift')) missed.push('dangling link');
  writeFileSync(target, JSON.stringify(valid));
  if (!check().includes('policy-drift')) missed.push('linked rules');
  assert.deepEqual(missed, []);
});

test('Square categories match every listed handler route in both server variants', () => {
  const groups = ['bookings', 'catalog', 'customers', 'inventory', 'locations', 'loyalty', 'orders', 'payments', 'webhooks'];
  let previous;
  for (const server of ['square-mcp', 'square-hardened-mcp']) {
    const dir = join(repo, 'mcp-servers', server);
    const report = inspectServer(dir);
    assert.deepEqual(report.violations, []);
    assert.equal(report.policy, true);
    assert.equal(report.tools.length, 50);
    const rules = JSON.parse(readFileSync(join(dir, '.mcp-prune-rules.json'), 'utf8'));
    assert.deepEqual(Object.keys(rules.categories).sort(), groups);
    const lines = readFileSync(join(dir, 'mcp-server/src/index.ts'), 'utf8').split('\n');
    for (const { name, handler: [start, end] } of report.tools) {
      const body = lines.slice(start - 1, end).join('\n');
      const routes = [...body.matchAll(/let url = "https:\/\/connect\.squareup\.com\/v2\/([a-z]+)(?=\/|")/g)];
      assert.equal(routes.length, 1, name);
      const category = name === 'RefundPayment' ? 'payments' : routes[0][1];
      if (name === 'RefundPayment') assert.equal(routes[0][1], 'refunds');
      assert.ok(rules.categories[category]?.includes(name), name);
    }
    if (previous) assert.deepEqual(rules.categories, previous);
    previous = rules.categories;
  }
});

test('a stale category prevents both guide and registry publication', t => {
  const root = mkdtempSync(join(tmpdir(), 'policy publication '));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const dir = join(root, 'mcp-servers/demo-hardened-mcp');
  const pkg = join(dir, 'mcp-server');
  const guide = join(pkg, 'README.md');
  const registry = join(root, 'mcp-servers/_registry.json');
  const file = join(dir, '.mcp-prune-rules.json');
  mkdirSync(join(pkg, 'src'), { recursive: true });
  writeFileSync(join(pkg, 'src/index.ts'), source);
  const run = () => spawnSync(process.execPath, [join(repo, 'bin/gen-mcp-registry.mjs'), '--root', root, '--guides'],
    { encoding: 'utf8', timeout: 15000 });
  const rules = { allowlist: ['read'], categories: { records: ['read'] } };
  writeFileSync(file, JSON.stringify(rules));
  const initial = run();
  assert.equal(initial.status, 0, initial.stderr);
  const prior = readFileSync(registry);
  const stale = readFileSync(guide, 'utf8') + 'stale\n';
  writeFileSync(guide, stale);
  rules.categories.records = ['other'];
  writeFileSync(file, JSON.stringify(rules));
  const rejected = run();
  assert.equal(rejected.status, 1);
  assert.match(rejected.stderr, /failed inspection/);
  assert.deepEqual(readFileSync(registry), prior);
  assert.equal(readFileSync(guide, 'utf8'), stale);
});

const curated = [
  'github-mcp', 'github-hardened-mcp', 'openai-hardened-mcp', 'posthog-hardened-mcp',
  'square-mcp', 'square-hardened-mcp', 'stripe-mcp', 'stripe-hardened-mcp',
];

test('a missing required policy fails inspection before publishing any registry changes', t => {
  const root = mkdtempSync(join(tmpdir(), 'missing-policy-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const catalog = join(root, 'mcp-servers');
  const missed = [];
  for (const name of curated) {
    const dir = join(catalog, name);
    mkdirSync(join(dir, 'mcp-server/src'), { recursive: true });
    writeFileSync(join(dir, 'mcp-server/src/index.ts'), source);
    if (!inspectServer(dir).violations.some(v => v.kind === 'policy-drift')) missed.push(name);
  }
  const registry = join(catalog, '_registry.json');
  writeFileSync(registry, '{}\n');
  const result = spawnSync(process.execPath, [join(repo, 'bin/gen-mcp-registry.mjs'), '--root', root, '--guides'],
    { encoding: 'utf8', timeout: 15000 });
  assert.equal(result.status, 1, result.stderr);
  assert.deepEqual(missed, []);
  assert.match(result.stderr, /failed inspection/);
  assert.equal(readFileSync(registry, 'utf8'), '{}\n');
});

test('unsupported policy restrictions and misspelled counts cannot pass as active controls', t => {
  const run = fixture(t);
  for (const extra of [{ deny: ['read'] }, { afterCount: 5 }, { strategy: 'name' }]) {
    const result = run(source, { allowlist: ['read'], ...extra });
    assert.equal(result.code, 1, JSON.stringify(extra));
    assert.equal(result.summary.violations, 1);
  }
});

test('shipped policies equal offline tool lists and statically matched handlers', async () => {
  const { recordingServer } = await import('./recording-server.mjs');
  const catalog = join(repo, 'mcp-servers');
  const policies = readdirSync(catalog).filter(name => existsSync(join(catalog, name, '.mcp-prune-rules.json')));
  assert.deepEqual(policies.sort(), [...curated].sort());
  for (const name of curated) {
    const dir = join(repo, 'mcp-servers', name);
    const report = inspectServer(dir);
    assert.deepEqual(report.violations, [], name);
    assert.equal(report.policy, true, name);
    const policy = JSON.parse(readFileSync(join(dir, '.mcp-prune-rules.json'), 'utf8'));
    const expected = policy.allowlist ?? policy.keep.map(pattern => pattern.slice(1, -1));
    const runtime = recordingServer(readFileSync(join(dir, 'mcp-server/src/index.ts'), 'utf8'));
    const listed = Array.from((await runtime.list({})).tools, tool => tool.name).sort();
    assert.deepEqual(listed, expected.sort(), name);
    assert.deepEqual(listed, report.tools.filter(tool => tool.handler).map(tool => tool.name).sort(), name);
    await assert.rejects(runtime.call({ params: { name: 'unlisted-fixture', arguments: {} } }), { code: -32602 });
    assert.equal(runtime.requests.length, 0);
  }
});
