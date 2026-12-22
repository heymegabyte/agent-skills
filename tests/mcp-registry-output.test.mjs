import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  existsSync,
  linkSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

const generator = join(import.meta.dirname, '../bin/gen-mcp-registry.mjs');
const audit = join(import.meta.dirname, '../bin/audit-mcp-fleet.mjs');
function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'registry output '));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const fleet = join(root, 'mcp-servers');
  const server = 'demo-hardened-mcp';
  const dir = join(fleet, server);
  const pkg = join(dir, 'mcp-server');
  const guide = join(pkg, 'README.md');
  const registry = join(fleet, '_registry.json');
  const evals = join(dir, 'evals');
  mkdirSync(join(pkg, 'src'), { recursive: true });
  mkdirSync(evals);
  writeFileSync(
    join(pkg, 'src/index.ts'),
    `
    const ReadInputSchema = z.object({}).strict();
    server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: [
      {name:'read', description:'Read a record',inputSchema:{type:'object',properties:{}}}
    ] }));
    server.setRequestHandler(CallToolRequestSchema, async request=>{
      if (request.params.name === 'read') return ReadInputSchema.parse(request.params.arguments);
    });
    throw new Error("must never execute");
  `,
  );
  const suite = JSON.stringify({ server, tests: [{ id: 'first', tool: 'read' }] });
  writeFileSync(join(evals, 'one.json'), suite);
  function run(...args) {
    const cmd = args[0] === audit ? args.shift() : generator;
    const r = spawnSync(process.execPath, [cmd, '--root', root, ...args], {
      encoding: 'utf8',
      timeout: 15000,
    });
    assert.ifError(r.error);
    return r;
  }
  const initial = run('--guides');
  assert.equal(initial.status, 0, initial.stderr);
  return { root, fleet, pkg, guide, registry, evals, run, suite };
}

test('invalid suites cannot refresh registry or guides', (t) => {
  const { registry, guide, evals, run, suite } = fixture(t);
  const prior = readFileSync(registry);
  const stale = readFileSync(guide, 'utf8') + 'stale\n';
  writeFileSync(guide, stale);
  for (const body of [
    '{',
    suite,
    suite.replace('demo-hardened-mcp', 'other-mcp'),
    JSON.stringify({ server: 'demo-hardened-mcp', tests: [] }),
  ]) {
    writeFileSync(join(evals, 'two.json'), body);
    assert.equal(run('--guides').status, 1);
    assert.deepEqual(readFileSync(registry), prior);
    assert.equal(readFileSync(guide, 'utf8'), stale);
  }
});

test('ownership requires the exact generated header and matching server', (t) => {
  const { guide, run } = fixture(t);
  for (const content of [
    'Notes: Auto-generated from OpenAPI spec',
    'Manual\n<!-- generated:mcp-catalog -->',
    '# other-mcp\n\n<!-- generated:mcp-catalog -->\n',
  ]) {
    writeFileSync(guide, content);
    assert.equal(run('--guides').status, 1);
    assert.equal(readFileSync(guide, 'utf8'), content);
  }
});

test('linked outputs never redirect generation or satisfy a clean check', (t) => {
  const { root, registry, run } = fixture(t);
  const target = join(root, 'outside');
  writeFileSync(target, readFileSync(registry));
  rmSync(registry);
  symlinkSync(target, registry);
  assert.equal(run('--check').status, 1);
  writeFileSync(target, 'untouched');
  assert.equal(run().status, 1);
  assert.equal(readFileSync(target, 'utf8'), 'untouched');
  rmSync(registry);
  linkSync(target, registry);
  assert.equal(run().status, 0);
  assert.equal(readFileSync(target, 'utf8'), 'untouched');
  assert.equal(run('--check').status, 0);
});

test('ambiguous server and input entries fail discovery', (t) => {
  const { fleet, pkg, root, run, registry } = fixture(t);
  const alias = join(fleet, 'other-mcp');
  symlinkSync(join(fleet, 'demo-hardened-mcp'), alias);
  assert.equal(run().status, 1);
  assert.equal(run(audit, '--json').status, 1);
  rmSync(alias);
  const entry = join(pkg, 'src/index.ts');
  const copy = join(root, 'copy');
  writeFileSync(copy, readFileSync(entry));
  rmSync(entry);
  symlinkSync(copy, entry);
  assert.equal(run('--check').status, 1);
  assert.ok(existsSync(registry));
});

test('a staging error preserves both previous outputs and removes temporary files', (t) => {
  const { root, fleet, pkg, registry, guide, run } = fixture(t);
  const stale = readFileSync(guide, 'utf8') + 'out of date\n';
  writeFileSync(guide, stale);
  writeFileSync(registry, 'old registry');
  const before = [readdirSync(fleet), readdirSync(pkg)];
  const fault = join(root, 'fail-write.mjs');
  writeFileSync(
    fault,
    `
    import fs from 'node:fs';
    import {syncBuiltinESMExports} from 'node:module';
    const write=fs.writeFileSync;
    let count=0;
    fs.writeFileSync=(...args)=>{
      if(++count===2) throw new Error('simulated disk full');
      return write(...args);
    };
    syncBuiltinESMExports();
  `,
  );
  assert.equal(run('--check').status, 1);
  const result = spawnSync(
    process.execPath,
    ['--import', fault, generator, '--root', root, '--guides'],
    { encoding: 'utf8', timeout: 15000 },
  );
  assert.equal(result.status, 1);
  assert.match(result.stderr, /simulated disk full/);
  assert.equal(readFileSync(registry, 'utf8'), 'old registry');
  assert.equal(readFileSync(guide, 'utf8'), stale);
  assert.deepEqual([readdirSync(fleet), readdirSync(pkg)], before);
  assert.equal(run('--guides').status, 0);
  assert.equal(run('--check').status, 0);
});

test('base bearer guides match the process binding and API destination', () => {
  const hosts = {
    github: 'api.github.com',
    openai: 'api.openai.com',
    posthog: 'us.posthog.com',
    resend: 'api.resend.com',
    square: 'connect.squareup.com',
    stripe: 'api.stripe.com',
  };
  for (const [provider, host] of Object.entries(hosts)) {
    const pkg = join(import.meta.dirname, '../mcp-servers', provider + '-mcp', 'mcp-server');
    const guide = readFileSync(join(pkg, 'README.md'), 'utf8');
    const source = readFileSync(join(pkg, 'src/index.ts'), 'utf8');
    assert.ok(source.includes("process.env['API_KEY']"), provider);
    assert.ok(source.includes('https://' + host), provider);
    assert.ok(guide.includes('`API_KEY`'), provider);
    assert.ok(guide.includes('https://' + host), provider);
    assert.match(guide, /reject redirects/);
    assert.match(guide, /tools\/list/);
    assert.match(guide, /before retrying/);
  }
});
