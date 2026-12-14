import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';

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
